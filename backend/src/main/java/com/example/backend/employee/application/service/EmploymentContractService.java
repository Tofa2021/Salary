package com.example.backend.employee.application.service;

import com.example.backend.department.api.DepartmentLookup;
import com.example.backend.employee.api.dto.CreateEmploymentContractCommand;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.api.dto.UpdateEmploymentContractCommand;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidDepartmentException;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidPositionException;
import com.example.backend.employee.domain.exception.employee.EmployeeNotFoundException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractNotFoundException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractNumberAlreadyExistsException;
import com.example.backend.employee.domain.exception.employmentcontract.InvalidEmploymentContractPeriodException;
import com.example.backend.employee.domain.model.ContractType;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import com.example.backend.employee.domain.model.EmploymentType;
import com.example.backend.employee.domain.policy.MainJobPolicy;
import com.example.backend.employee.domain.port.EmployeeRepository;
import com.example.backend.employee.domain.port.EmploymentContractRepository;
import com.example.backend.position.api.PositionLookup;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RequiredArgsConstructor
public class EmploymentContractService {
    private final EmploymentContractRepository employmentContractRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentLookup departmentLookup;
    private final PositionLookup positionLookup;
    private final MainJobPolicy mainJobPolicy;
    private final Clock clock;

    public EmploymentContractResult create(CreateEmploymentContractCommand command) {
        Long employeeId = command.employeeId();
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new EmployeeNotFoundException(employeeId));
        employee.ensureNotDismissed();

        if (command.startDate().isBefore(employee.getHireDate())) {
            throw new InvalidEmploymentContractPeriodException(employee.getHireDate(), command.startDate());
        }

        if (employmentContractRepository.existsByContractNumber(command.contractNumber())) {
            throw new EmploymentContractNumberAlreadyExistsException(command.contractNumber());
        }

        validateDepartmentAndPosition(command.departmentId(), command.positionId());

        EmploymentContract contract = EmploymentContract.create(
                employeeId,
                command.departmentId(),
                command.positionId(),
                command.contractNumber(),
                command.startDate(),
                command.endDate(),
                ContractType.from(command.contractType()),
                EmploymentType.from(command.employmentType()),
                command.baseSalary(),
                command.hourlyRate(),
                command.workHoursPerWeek(),
                command.mainJob()
        );

        if (command.mainJob()) {
            List<EmploymentContract> existingMainContracts = employmentContractRepository.findByEmployeeId(employeeId).stream()
                    .filter(EmploymentContract::isMainJob)
                    .toList();
            mainJobPolicy.ensureNoOverlappingMainJob(
                    contract, contract.getStartDate(), contract.getEndDate(), true, existingMainContracts
            );
        }

        return toResult(employmentContractRepository.save(contract), today());
    }

    public EmploymentContractResult getById(Long id) {
        return toResult(findById(id), today());
    }

    public Optional<EmploymentContractResult> findByIdOptional(Long id) {
        return employmentContractRepository.findById(id).map(contract -> toResult(contract, today()));
    }

    public List<EmploymentContractResult> findByEmployee(Long employeeId) {
        if (!employeeRepository.existsById(employeeId)) {
            throw new EmployeeNotFoundException(employeeId);
        }
        LocalDate today = today();
        return employmentContractRepository.findByEmployeeId(employeeId).stream()
                .map(contract -> toResult(contract, today))
                .toList();
    }

    public EmploymentContractResult findActiveMainOnDate(Long employeeId, LocalDate date) {
        EmploymentContract contract = employmentContractRepository.findActiveMainOnDate(employeeId, date)
                .orElseThrow(() -> new EmploymentContractNotFoundException(
                        "No active main contract for employee " + employeeId + " on " + date));
        return toResult(contract, date);
    }

    public EmploymentContractResult update(Long id, UpdateEmploymentContractCommand command) {
        EmploymentContract contract = findById(id);

        BigDecimal base = command.baseSalary() != null ? command.baseSalary() : contract.getBaseSalary();
        BigDecimal hourly = command.hourlyRate() != null ? command.hourlyRate() : contract.getHourlyRate();
        contract.changeSalary(base, hourly);

        if (command.workHoursPerWeek() != null) {
            contract.changeWorkHours(command.workHoursPerWeek());
        }
        if (command.employmentType() != null) {
            contract.changeEmploymentType(EmploymentType.from(command.employmentType()), today());
        }

        employmentContractRepository.save(contract);
        return toResult(contract, today());
    }

    public EmploymentContractResult transfer(Long contractId, Long newDepartmentId, Long newPositionId) {
        EmploymentContract contract = findById(contractId);
        validateDepartmentAndPosition(newDepartmentId, newPositionId);
        contract.transferTo(newDepartmentId, newPositionId, today());
        employmentContractRepository.save(contract);
        return toResult(contract, today());
    }

    public EmploymentContractResult terminate(Long id, LocalDate terminationDate) {
        EmploymentContract contract = findById(id);
        contract.terminate(terminationDate);
        employmentContractRepository.save(contract);
        return toResult(contract, today());
    }

    public EmploymentContractResult extend(Long id, LocalDate newEndDate) {
        EmploymentContract contract = findById(id);
        if (contract.isMainJob()) {
            List<EmploymentContract> existingMainContracts = employmentContractRepository.findByEmployeeId(contract.getEmployeeId()).stream()
                    .filter(EmploymentContract::isMainJob)
                    .toList();
            mainJobPolicy.ensureNoOverlappingMainJob(
                    contract, contract.getStartDate(), newEndDate, true, existingMainContracts
            );
        }
        contract.extend(newEndDate);
        employmentContractRepository.save(contract);
        return toResult(contract, today());
    }

    public void delete(Long id) {
        employmentContractRepository.delete(findById(id));
    }

    public List<EmploymentContractResult> findExpiring(int days) {
        LocalDate today = today();
        LocalDate to = today.plusDays(days);
        return employmentContractRepository.findExpiring(today, to).stream()
                .map(c -> toResult(c, today))
                .toList();
    }

    private void validateDepartmentAndPosition(Long departmentId, Long positionId) {
        if (departmentId != null && departmentLookup.findById(departmentId).isEmpty()) {
            throw new EmployeeInvalidDepartmentException(departmentId);
        }
        if (positionId != null && positionLookup.findById(positionId).isEmpty()) {
            throw new EmployeeInvalidPositionException(positionId);
        }
    }

    private EmploymentContract findById(Long id) {
        return employmentContractRepository.findById(id)
                .orElseThrow(() -> new EmploymentContractNotFoundException(id));
    }

    private EmploymentContractResult toResult(EmploymentContract contract, LocalDate today) {
        return new EmploymentContractResult(
                contract.getId(),
                contract.getEmployeeId(),
                contract.getDepartmentId(),
                contract.getPositionId(),
                contract.getContractNumber(),
                contract.getStartDate(),
                contract.getEndDate(),
                contract.getContractType(),
                contract.getEmploymentType(),
                contract.getBaseSalary(),
                contract.getHourlyRate(),
                contract.getWorkHoursPerWeek(),
                contract.isMainJob(),
                contract.isActiveOnDate(today)
        );
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    public boolean existsByPositionId(Long id) {
        return employmentContractRepository.existsByPositionId(id);
    }
}
