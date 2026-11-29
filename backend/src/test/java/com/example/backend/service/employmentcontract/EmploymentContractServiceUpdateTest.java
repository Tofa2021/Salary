package com.example.backend.service.employmentcontract;

import com.example.backend.department.api.dto.DepartmentResult;
import com.example.backend.department.api.dto.DepartmentView;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.api.dto.UpdateEmploymentContractCommand;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidDepartmentException;
import com.example.backend.employee.domain.exception.employee.SameDepartmentException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractNotFoundException;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import com.example.backend.employee.domain.model.EmploymentType;
import com.example.backend.position.api.dto.PositionView;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class EmploymentContractServiceUpdateTest extends BaseEmploymentContractServiceTest {

    @Test
    void update_allFields_updatesEverything() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));

        var command = new UpdateEmploymentContractCommand(
                BigDecimal.valueOf(2000), null, 20, "PART_TIME");

        EmploymentContractResult result = contractService.update(10L, command);

        assertThat(result.baseSalary()).isEqualByComparingTo("2000");
        assertThat(result.workHoursPerWeek()).isEqualTo(20);
        assertThat(result.employmentType()).isEqualTo(EmploymentType.PART_TIME);
        verify(contractRepository).save(contract);
    }

    @Test
    void update_allNullFields_doesNotChangeAnything() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));

        var command = new UpdateEmploymentContractCommand(null, null, null, null);

        EmploymentContractResult result = contractService.update(10L, command);

        assertThat(result.baseSalary()).isEqualByComparingTo("1000");
        assertThat(result.workHoursPerWeek()).isEqualTo(40);
        assertThat(result.employmentType()).isEqualTo(EmploymentType.FULL_TIME);
    }

    @Test
    void update_onlySalaryChanged() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));

        var command = new UpdateEmploymentContractCommand(
                BigDecimal.valueOf(2500), null, null, null);

        EmploymentContractResult result = contractService.update(10L, command);

        assertThat(result.baseSalary()).isEqualByComparingTo("2500");
        assertThat(result.workHoursPerWeek()).isEqualTo(40);
    }

    @Test
    void transfer_Success_UpdatesDepartmentAndPosition() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(2L)).thenReturn(Optional.of(new DepartmentView(2L, "Sales")));
        when(positionLookup.findById(3L)).thenReturn(Optional.of(new PositionView(3L, "Lead")));

        EmploymentContractResult result = contractService.transfer(10L, 2L, 3L);

        assertThat(result.departmentId()).isEqualTo(2L);
        assertThat(result.positionId()).isEqualTo(3L);
        verify(contractRepository).save(contract);
    }

    @Test
    void transfer_SameDepartmentAndPosition_Throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(1L)).thenReturn(Optional.of(new DepartmentResult(1L, "IT")));
        when(positionLookup.findById(1L)).thenReturn(Optional.of(new PositionView(1L, "Dev")));

        assertThatThrownBy(() -> contractService.transfer(10L, 1L, 1L))
                .isInstanceOf(SameDepartmentException.class);
    }

    @Test
    void transfer_DepartmentNotFound_Throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.transfer(10L, 99L, null))
                .isInstanceOf(EmployeeInvalidDepartmentException.class);
    }

    @Test
    void update_notFound_throws() {
        when(contractRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.update(99L,
                new UpdateEmploymentContractCommand(null, null, null, null)))
                .isInstanceOf(EmploymentContractNotFoundException.class);
    }
}
