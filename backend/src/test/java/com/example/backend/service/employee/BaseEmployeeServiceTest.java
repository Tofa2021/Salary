package com.example.backend.service.employee;

import com.example.backend.employee.api.dto.CreateEmployeeCommand;
import com.example.backend.employee.api.dto.EmployeeResult;
import com.example.backend.employee.api.dto.UpdateEmployeeCommand;
import com.example.backend.employee.application.service.EmployeeQueryService;
import com.example.backend.employee.application.service.EmployeeService;
import com.example.backend.employee.domain.model.*;
import com.example.backend.employee.domain.port.EmployeeRepository;
import com.example.backend.employee.domain.port.EmploymentContractRepository;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
abstract class BaseEmployeeServiceTest {

    @Mock
    protected EmployeeRepository employeeRepository;
    @Mock
    protected EmploymentContractRepository employmentContractRepository;
    @InjectMocks
    protected EmployeeService employeeService;
    @InjectMocks
    protected EmployeeQueryService employeeQueryService;

    protected Employee employee(Long id, String personnelNumber) {
        return employee(id, personnelNumber, null);
    }

    protected Employee employee(Long id, String personnelNumber, LocalDate dismissalDate) {
        return Employee.rehydrate(
                id,
                personnelNumber,
                "Иванов", "Иван", "Иванович",
                null, null, null,
                LocalDate.of(1990, 1, 1),
                LocalDate.of(2026, 1, 1),
                dismissalDate,
                "ivan@gmail.com", "+375251231231",
                Gender.MALE,
                0, false
        );
    }

    protected EmploymentContract activeContract(Long id, Long employeeId, LocalDate startDate, LocalDate endDate) {
        return EmploymentContract.rehydrate(
                id,
                employeeId,
                1L,
                1L,
                "C-" + id,
                startDate,
                endDate,
                endDate == null ? ContractType.INDEFINITE : ContractType.CONTRACT,
                EmploymentType.FULL_TIME,
                BigDecimal.valueOf(2000),
                null,
                40,
                true
        );
    }

    protected CreateEmployeeCommand createRequest(String personnelNumber) {
        return new CreateEmployeeCommand(
                personnelNumber, "Иванов", "Иван", "Иванович",
                null, null, null,
                "ivan@gmail.com", "+375251231231",
                Gender.MALE, LocalDate.of(1990, 1, 1),
                LocalDate.of(2026, 1, 1),
                false, 0
        );
    }

    protected UpdateEmployeeCommand updateRequest() {
        return new UpdateEmployeeCommand(
                "A", "B", "C",
                null, null, null,
                "asd@gmail.com", "+3751231231",
                null, null,
                null, null
        );
    }

    protected void stubSuccessCreate(String personnelNumber) {
        when(employeeRepository.existsByPersonnelNumber(personnelNumber)).thenReturn(false);
        when(employeeRepository.save(any(Employee.class))).thenAnswer(inv -> {
            Employee emp = inv.getArgument(0);
            return Employee.rehydrate(
                    1L,
                    emp.getPersonnelNumber(),
                    emp.getSurname(),
                    emp.getName(),
                    emp.getMiddleName(),
                    emp.getPassportSeries(),
                    emp.getPassportNumber(),
                    emp.getIdentificationNumber(),
                    emp.getBirthDate(),
                    emp.getHireDate(),
                    emp.getDismissalDate(),
                    emp.getEmail(),
                    emp.getPhone(),
                    emp.getGender(),
                    emp.getDependentChildrenCount(),
                    emp.isDisabled()
            );
        });
    }

    protected void assertEmployeeResult(EmployeeResult result, Employee expected) {
        assertThat(result.id()).isEqualTo(expected.getId());
        assertThat(result.personnelNumber()).isEqualTo(expected.getPersonnelNumber());
        assertThat(result.surname()).isEqualTo(expected.getSurname());
        assertThat(result.name()).isEqualTo(expected.getName());
        assertThat(result.hireDate()).isEqualTo(expected.getHireDate());
    }
}
