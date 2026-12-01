package com.example.backend.service.employee;

import com.example.backend.employee.domain.exception.employee.EmployeeNotFoundException;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmployeeServiceDeleteTest extends DeductionBaseEmployeeServiceTest {

    @Test
    void delete_WithoutContracts_Success() {
        Employee employee = employee(1L, "T-001");
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));
        when(employmentContractRepository.findByEmployeeId(1L)).thenReturn(List.of());

        employeeService.delete(1L);

        verify(employeeRepository).delete(employee);
    }

    @Test
    void delete_WithExistingContracts_ThrowsAndDoesNotDelete() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = activeContract(10L, 1L, LocalDate.of(2026, 1, 1), null);
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));
        when(employmentContractRepository.findByEmployeeId(1L)).thenReturn(List.of(contract));

        assertThatThrownBy(() -> employeeService.delete(1L))
                .isInstanceOf(IllegalStateException.class);

        verify(employeeRepository, never()).delete(any());
    }

    @Test
    void delete_NotFound_Throws() {
        when(employeeRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.delete(99L))
                .isInstanceOf(EmployeeNotFoundException.class);

        verify(employeeRepository, never()).delete(any());
    }
}
