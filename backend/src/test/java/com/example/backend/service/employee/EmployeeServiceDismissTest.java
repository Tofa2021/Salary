package com.example.backend.service.employee;

import com.example.backend.employee.api.dto.DismissCommand;
import com.example.backend.employee.api.dto.EmployeeResult;
import com.example.backend.employee.domain.exception.employee.DismissalDateBeforeHireDateException;
import com.example.backend.employee.domain.exception.employee.EmployeeDismissedException;
import com.example.backend.employee.domain.exception.employee.EmployeeNotFoundException;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmployeeServiceDismissTest extends DeductionBaseEmployeeServiceTest {

    @Test
    void dismiss_Success_TerminatesActiveContractsAndKeepsClosedOnes() {
        Employee employee = employee(1L, "T-001");
        LocalDate dismissalDate = LocalDate.of(2026, 6, 1);

        EmploymentContract indefiniteContract = activeContract(10L, 1L, LocalDate.of(2026, 1, 1), null);
        EmploymentContract futureEndingContract = activeContract(11L, 1L, LocalDate.of(2026, 2, 1), LocalDate.of(2026, 12, 31));
        EmploymentContract pastClosedContract = activeContract(12L, 1L, LocalDate.of(2026, 1, 1), LocalDate.of(2026, 3, 1));

        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));
        when(employmentContractRepository.findByEmployeeId(1L))
                .thenReturn(List.of(indefiniteContract, futureEndingContract, pastClosedContract));

        EmployeeResult result = employeeService.dismiss(1L, new DismissCommand(dismissalDate));

        assertThat(result.dismissalDate()).isEqualTo(dismissalDate);
        assertThat(indefiniteContract.getTerminationDate()).isEqualTo(dismissalDate);
        assertThat(futureEndingContract.getTerminationDate()).isEqualTo(dismissalDate);
        assertThat(pastClosedContract.getTerminationDate()).isNull();
        assertThat(pastClosedContract.getEndDate()).isEqualTo(LocalDate.of(2026, 3, 1));

        verify(employmentContractRepository).save(indefiniteContract);
        verify(employmentContractRepository).save(futureEndingContract);
        verify(employmentContractRepository, never()).save(pastClosedContract);
        verify(employeeRepository).save(employee);
    }

    @Test
    void dismiss_AlreadyDismissed_Throws() {
        Employee employee = employee(1L, "T-001", LocalDate.of(2026, 5, 1));
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));

        assertThatThrownBy(() -> employeeService.dismiss(1L, new DismissCommand(LocalDate.of(2026, 6, 1))))
                .isInstanceOf(EmployeeDismissedException.class);

        verify(employeeRepository, never()).save(any());
        verifyNoInteractions(employmentContractRepository);
    }

    @Test
    void dismiss_BeforeHireDate_Throws() {
        Employee employee = employee(1L, "T-001");
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));

        assertThatThrownBy(() -> employeeService.dismiss(1L, new DismissCommand(LocalDate.of(2025, 12, 31))))
                .isInstanceOf(DismissalDateBeforeHireDateException.class);

        verify(employeeRepository, never()).save(any());
        verifyNoInteractions(employmentContractRepository);
    }

    @Test
    void dismiss_NotFound_Throws() {
        when(employeeRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.dismiss(99L, new DismissCommand(LocalDate.now())))
                .isInstanceOf(EmployeeNotFoundException.class);
    }
}
