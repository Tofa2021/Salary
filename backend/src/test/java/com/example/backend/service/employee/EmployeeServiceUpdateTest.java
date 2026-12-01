package com.example.backend.service.employee;

import com.example.backend.employee.api.dto.EmployeeResult;
import com.example.backend.employee.api.dto.UpdateEmployeeCommand;
import com.example.backend.employee.domain.exception.employee.EmployeeDismissedException;
import com.example.backend.employee.domain.exception.employee.EmployeeNotFoundException;
import com.example.backend.employee.domain.model.Employee;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmployeeServiceUpdateTest extends DeductionBaseEmployeeServiceTest {

    @Test
    void update_AllFields_UpdatesEverything() {
        Employee employee = employee(1L, "T-001");
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));

        EmployeeResult result = employeeService.update(1L, updateRequest());

        assertThat(result.surname()).isEqualTo("A");
        assertThat(result.name()).isEqualTo("B");
        assertThat(result.middleName()).isEqualTo("C");
        assertThat(result.email()).isEqualTo("asd@gmail.com");
        verify(employeeRepository).save(employee);
    }

    @Test
    void update_AllNullFields_DoesNotChangeAnything() {
        Employee employee = employee(1L, "T-001");
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));

        UpdateEmployeeCommand request = new UpdateEmployeeCommand(
                null, null, null,
                null, null, null,
                null, null,
                null, null,
                null, null);

        EmployeeResult result = employeeService.update(1L, request);

        assertThat(result.surname()).isEqualTo("Иванов");
        assertThat(result.name()).isEqualTo("Иван");
        verify(employeeRepository).save(employee);
    }

    @Test
    void update_OnlyNameChanged_OtherFieldsUnchanged() {
        Employee employee = employee(1L, "T-001");
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));

        UpdateEmployeeCommand request = new UpdateEmployeeCommand(
                null, "НовоеИмя", null,
                null, null, null,
                null, null,
                null, null,
                null, null);

        EmployeeResult result = employeeService.update(1L, request);

        assertThat(result.name()).isEqualTo("НовоеИмя");
        assertThat(result.surname()).isEqualTo("Иванов");
        verify(employeeRepository).save(employee);
    }

    @Test
    void update_DismissedEmployee_ThrowsAndDoesNotSave() {
        Employee employee = employee(1L, "T-001", LocalDate.of(2026, 5, 1));
        when(employeeRepository.findById(1L)).thenReturn(Optional.of(employee));

        assertThatThrownBy(() -> employeeService.update(1L, updateRequest()))
                .isInstanceOf(EmployeeDismissedException.class);

        verify(employeeRepository, never()).save(any());
    }

    @Test
    void update_NotFound_Throws() {
        when(employeeRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> employeeService.update(99L, updateRequest()))
                .isInstanceOf(EmployeeNotFoundException.class);
    }
}
