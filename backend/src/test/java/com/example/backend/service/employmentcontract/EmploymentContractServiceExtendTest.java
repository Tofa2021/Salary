package com.example.backend.service.employmentcontract;

import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractNotFoundException;
import com.example.backend.employee.domain.exception.employmentcontract.ExtendEmploymentContractException;
import com.example.backend.employee.domain.exception.employmentcontract.InvalidEmploymentContractPeriodException;
import com.example.backend.employee.domain.exception.employmentcontract.MainJobAlreadyExistsException;
import com.example.backend.employee.domain.model.ContractType;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import com.example.backend.employee.domain.model.EmploymentType;
import com.example.backend.shared.model.PaymentSystem;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmploymentContractServiceExtendTest extends DeductionBaseEmploymentContractServiceTest {

    @Test
    void extend_fixedTerm_success_setsNewEndDate() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = fixedTermContract(10L, employee, LocalDate.of(2026, 6, 1));
        LocalDate newEnd = LocalDate.of(2026, 12, 31);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(contractRepository.findOverlappingMainJobs(1L, 10L, LocalDate.of(2026, 1, 1), newEnd))
                .thenReturn(List.of());

        EmploymentContractResult result = contractService.extend(10L, newEnd);

        assertThat(result.endDate()).isEqualTo(newEnd);
        verify(contractRepository).save(contract);
    }

    @Test
    void extend_indefinite_throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));

        assertThatThrownBy(() -> contractService.extend(10L, LocalDate.of(2026, 12, 31)))
                .isInstanceOf(ExtendEmploymentContractException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void extend_newEndDateBeforeStart_throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = fixedTermContract(10L, employee, LocalDate.of(2026, 6, 1));
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));

        assertThatThrownBy(() -> contractService.extend(10L, LocalDate.of(2025, 12, 31)))
                .isInstanceOf(InvalidEmploymentContractPeriodException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void extend_newEndDateBeforeCurrentEnd_throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = fixedTermContract(10L, employee, LocalDate.of(2026, 6, 1));
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));

        assertThatThrownBy(() -> contractService.extend(10L, LocalDate.of(2026, 5, 1)))
                .isInstanceOf(ExtendEmploymentContractException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void extend_overlappingAnotherMainJob_throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract currentMain = fixedTermContract(10L, employee, LocalDate.of(2026, 6, 1));
        EmploymentContract plannedMain = EmploymentContract.rehydrate(
                11L, 1L, 1L, 1L, "C-11",
                LocalDate.of(2026, 7, 1), LocalDate.of(2026, 12, 31), null,
                ContractType.CONTRACT, EmploymentType.FULL_TIME,
                PaymentSystem.MONTHLY_SALARY, BigDecimal.valueOf(1500), 40, true
        );

        when(contractRepository.findById(10L)).thenReturn(Optional.of(currentMain));
        when(contractRepository.findOverlappingMainJobs(1L, 10L, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 9, 1)))
                .thenReturn(List.of(plannedMain));

        assertThatThrownBy(() -> contractService.extend(10L, LocalDate.of(2026, 9, 1)))
                .isInstanceOf(MainJobAlreadyExistsException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void extend_notFound_throws() {
        when(contractRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.extend(99L, LocalDate.of(2026, 12, 31)))
                .isInstanceOf(EmploymentContractNotFoundException.class);

        verify(contractRepository, never()).save(any());
    }
}
