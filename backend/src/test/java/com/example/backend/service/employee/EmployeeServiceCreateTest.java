package com.example.backend.service.employee;

import com.example.backend.employee.api.dto.EmployeeResult;
import com.example.backend.employee.domain.exception.employee.EmployeePersonnelNumberAlreadyExistsException;
import com.example.backend.employee.domain.model.Employee;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmployeeServiceCreateTest extends DeductionBaseEmployeeServiceTest {

    @Test
    void create_ValidRequest_Success() {
        stubSuccessCreate("T-001");

        EmployeeResult result = employeeService.create(createRequest("T-001"));

        assertThat(result.id()).isEqualTo(1L);
        assertThat(result.personnelNumber()).isEqualTo("T-001");
        assertThat(result.surname()).isEqualTo("Иванов");
        assertThat(result.name()).isEqualTo("Иван");

        verify(employeeRepository).existsByPersonnelNumber("T-001");
        verify(employeeRepository, times(1)).save(any(Employee.class));
    }

    @Test
    void create_DuplicatePersonnelNumber_ThrowsAndDoesNotSave() {
        when(employeeRepository.existsByPersonnelNumber("T-001")).thenReturn(true);

        assertThatThrownBy(() -> employeeService.create(createRequest("T-001")))
                .isInstanceOf(EmployeePersonnelNumberAlreadyExistsException.class)
                .hasMessageContaining("T-001");

        verify(employeeRepository, never()).save(any());
    }
}
