package com.example.backend.service.employmentcontract;

import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.domain.exception.employee.EmployeeDismissedException;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidDepartmentException;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidPositionException;
import com.example.backend.employee.domain.exception.employee.EmployeeNotFoundException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractNumberAlreadyExistsException;
import com.example.backend.employee.domain.exception.employmentcontract.InvalidEmploymentContractPeriodException;
import com.example.backend.employee.domain.exception.employmentcontract.MainJobAlreadyExistsException;
import com.example.backend.employee.domain.exception.employmentcontract.UnknownEmploymentContractTypeException;
import com.example.backend.employee.domain.model.ContractType;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmploymentContractServiceCreateTest extends DeductionBaseEmploymentContractServiceTest {

    @Test
    void create_Success() {
        Employee employee = employee(1L, "T-001");
        stubCreateSuccess(employee);

        EmploymentContractResult result = contractService.create(createCommand("C-001", "INDEFINITE", true));

        assertThat(result.id()).isEqualTo(1L);
        assertThat(result.contractNumber()).isEqualTo("C-001");
        assertThat(result.contractType()).isEqualTo(ContractType.INDEFINITE);
        assertThat(result.mainJob()).isTrue();
        assertThat(result.active()).isTrue();

        verify(contractRepository).existsByContractNumber("C-001");
        verify(contractRepository).save(any(EmploymentContract.class));
    }

    @Test
    void create_EmployeeNotFound_Throws() {
        when(employeeRepository.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.create(createCommand("C-001", "INDEFINITE", true)))
                .isInstanceOf(EmployeeNotFoundException.class)
                .hasMessageContaining("1");

        verify(contractRepository, never()).save(any());
    }

    @Test
    void create_DismissedEmployee_Throws() {
        Employee dismissed = employee(1L, "T-001", LocalDate.of(2026, 5, 1));
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(dismissed));

        assertThatThrownBy(() -> contractService.create(createCommand("C-001", "INDEFINITE", true)))
                .isInstanceOf(EmployeeDismissedException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void create_StartDateBeforeEmployeeHireDate_Throws() {
        Employee employee = employee(1L, "T-001");
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));

        var command = createCommand(
                "C-001", "INDEFINITE",
                LocalDate.of(2025, 12, 1), null, true
        );

        assertThatThrownBy(() -> contractService.create(command))
                .isInstanceOf(InvalidEmploymentContractPeriodException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void create_DepartmentNotFound_Throws() {
        Employee employee = employee(1L, "T-001");
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));
        when(contractRepository.existsByContractNumber(any())).thenReturn(false);
        when(departmentLookup.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.create(createCommand("C-001", "INDEFINITE", true)))
                .isInstanceOf(EmployeeInvalidDepartmentException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void create_PositionNotFound_Throws() {
        Employee employee = employee(1L, "T-001");
        stubCreateBase(employee);
        when(positionLookup.findById(1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.create(createCommand("C-001", "INDEFINITE", true)))
                .isInstanceOf(EmployeeInvalidPositionException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void create_DuplicateContractNumber_Throws() {
        Employee employee = employee(1L, "T-001");
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));
        when(contractRepository.existsByContractNumber("C-001")).thenReturn(true);

        assertThatThrownBy(() -> contractService.create(createCommand("C-001", "INDEFINITE", true)))
                .isInstanceOf(EmploymentContractNumberAlreadyExistsException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void create_EndDateBeforeStartDate_Throws() {
        Employee employee = employee(1L, "T-001");
        stubCreateBase(employee);

        var request = createCommand(
                "C-001", "FIXED_TERM",
                LocalDate.of(2026, 6, 1),
                LocalDate.of(2026, 1, 1),
                true);

        assertThatThrownBy(() -> contractService.create(request))
                .isInstanceOf(InvalidEmploymentContractPeriodException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void create_MainJobAlreadyExists_Throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract existing = contract(10L, employee);
        stubCreateBase(employee);
        when(contractRepository.findOverlappingMainJobs(1L, null, LocalDate.of(2026, 1, 1), null))
                .thenReturn(List.of(existing));

        assertThatThrownBy(() -> contractService.create(createCommand("C-001", "INDEFINITE", true)))
                .isInstanceOf(MainJobAlreadyExistsException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void create_NotMainJob_DoesNotCheckExistingMain() {
        Employee employee = employee(1L, "T-001");
        stubCreateBase(employee);

        contractService.create(createCommand("C-001", "CONTRACT", false));

        verify(contractRepository, never()).findByEmployeeId(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"INVALID", "", "  "})
    void create_InvalidContractType_Throws(String type) {
        Employee employee = employee(1L, "T-001");
        stubCreateBase(employee);

        assertThatThrownBy(() -> contractService.create(createCommand("C-001", type, true)))
                .isInstanceOf(UnknownEmploymentContractTypeException.class);

        verify(contractRepository, never()).save(any());
    }

    @ParameterizedTest
    @NullSource
    void create_NullContractType_Throws(String type) {
        Employee employee = employee(1L, "T-001");
        stubCreateBase(employee);

        assertThatThrownBy(() -> contractService.create(createCommand("C-001", type, true)))
                .isInstanceOf(UnknownEmploymentContractTypeException.class);
    }
}
