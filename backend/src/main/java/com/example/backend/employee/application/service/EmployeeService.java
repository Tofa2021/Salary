package com.example.backend.employee.application.service;

import com.example.backend.department.api.DepartmentLookup;
import com.example.backend.employee.api.dto.CreateEmployeeCommand;
import com.example.backend.employee.api.dto.DismissCommand;
import com.example.backend.employee.api.dto.EmployeeResult;
import com.example.backend.employee.api.dto.UpdateEmployeeCommand;
import com.example.backend.employee.domain.exception.employee.EmployeeNotFoundException;
import com.example.backend.employee.domain.exception.employee.EmployeePersonnelNumberAlreadyExistsException;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import com.example.backend.employee.domain.port.EmployeeRepository;
import com.example.backend.employee.domain.port.EmploymentContractRepository;
import com.example.backend.position.api.PositionLookup;
import lombok.RequiredArgsConstructor;

import java.time.LocalDate;
import java.util.List;

@RequiredArgsConstructor
public class EmployeeService {
    private final EmployeeRepository employeeRepository;
    private final EmploymentContractRepository employmentContractRepository;
    private final DepartmentLookup departmentLookup;
    private final PositionLookup positionLookup;

    public EmployeeResult create(CreateEmployeeCommand command) {
        if (employeeRepository.existsByPersonnelNumber(command.personnelNumber())) {
            throw new EmployeePersonnelNumberAlreadyExistsException(command.personnelNumber());
        }

        Employee employee = Employee.hire(
                command.personnelNumber(),
                command.surname(),
                command.name(),
                command.middleName(),
                command.passportSeries(),
                command.passportNumber(),
                command.identificationNumber(),
                command.email(),
                command.phone(),
                command.gender(),
                command.birthDate(),
                command.hireDate(),
                command.childrenCount(),
                command.disable()
        );

        return toResult(employeeRepository.save(employee));
    }

    public EmployeeResult update(Long id, UpdateEmployeeCommand command) {
        Employee employee = findEmployee(id);

        employee.updatePersonalData(command.surname(), command.name(), command.middleName());
        employee.updateContacts(command.email(), command.phone());
        employee.updateDocuments(
                command.passportSeries(),
                command.passportNumber(),
                command.identificationNumber(),
                command.birthDate(),
                command.gender()
        );
        employee.updateBenefits(command.disabled(), command.childrenCount());

        employeeRepository.save(employee);
        return toResult(employee);
    }

    public EmployeeResult dismiss(Long id, DismissCommand request) {
        Employee employee = findEmployee(id);
        LocalDate dismissalDate = request.dismissalDate();
        employee.dismiss(dismissalDate);

        List<EmploymentContract> contracts = employmentContractRepository.findByEmployeeId(id);
        for (EmploymentContract contract : contracts) {
            if (contract.getEndDate() == null || contract.getEndDate().isAfter(dismissalDate)) {
                contract.terminate(dismissalDate);
                employmentContractRepository.save(contract);
            }
        }

        employeeRepository.save(employee);
        return toResult(employee);
    }

    public EmployeeResult rehire(Long id, LocalDate newHireDate) {
        Employee employee = findEmployee(id);
        employee.rehire(newHireDate);
        employeeRepository.save(employee);
        return toResult(employee);
    }

    public void delete(Long id) {
        Employee employee = findEmployee(id);
        if (!employmentContractRepository.findByEmployeeId(id).isEmpty()) {
            throw new IllegalStateException("Employee with id = " + id + " has contracts");
        }
        employeeRepository.delete(employee);
    }


    private Employee findEmployee(Long id) {
        return employeeRepository.findById(id)
                .orElseThrow(() -> new EmployeeNotFoundException(id));
    }

    private EmployeeResult toResult(Employee employee) {
        return new EmployeeResult(
                employee.getId(),
                employee.getPersonnelNumber(),
                employee.getSurname(),
                employee.getName(),
                employee.getMiddleName(),
                employee.getEmail(),
                employee.getPhone(),
                employee.getHireDate(),
                employee.getDismissalDate()
        );
    }
}
