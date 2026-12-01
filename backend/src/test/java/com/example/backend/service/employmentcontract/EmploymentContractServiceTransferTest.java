package com.example.backend.service.employmentcontract;

import com.example.backend.department.api.dto.DepartmentResult;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidDepartmentException;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidPositionException;
import com.example.backend.employee.domain.exception.employee.SameDepartmentException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractAlreadyTerminatedException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractNotFoundException;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import com.example.backend.position.api.dto.PositionResult;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class EmploymentContractServiceTransferTest extends DeductionBaseEmploymentContractServiceTest {

    @Test
    void transfer_NewDepartmentAndPosition_Success() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(2L)).thenReturn(Optional.of(new DepartmentResult(2L, "Sales", "SLS", null)));
        when(positionLookup.findById(3L)).thenReturn(Optional.of(mock(PositionResult.class)));

        EmploymentContractResult result = contractService.transfer(10L, 2L, 3L);

        assertThat(result.departmentId()).isEqualTo(2L);
        assertThat(result.positionId()).isEqualTo(3L);
        verify(contractRepository).save(contract);
    }

    @Test
    void transfer_NewDepartmentOnly_KeepsOldPosition() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(2L)).thenReturn(Optional.of(new DepartmentResult(2L, "Sales", "SLS", null)));

        EmploymentContractResult result = contractService.transfer(10L, 2L, null);

        assertThat(result.departmentId()).isEqualTo(2L);
        assertThat(result.positionId()).isEqualTo(1L);
        verify(contractRepository).save(contract);
        verifyNoInteractions(positionLookup);
    }

    @Test
    void transfer_SameDepartmentNewPosition_Success() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(1L)).thenReturn(Optional.of(new DepartmentResult(1L, "IT", "IT", null)));
        when(positionLookup.findById(5L)).thenReturn(Optional.of(mock(PositionResult.class)));

        EmploymentContractResult result = contractService.transfer(10L, 1L, 5L);

        assertThat(result.departmentId()).isEqualTo(1L);
        assertThat(result.positionId()).isEqualTo(5L);
        verify(contractRepository).save(contract);
    }

    @Test
    void transfer_SameDepartmentAndSamePosition_Throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(1L)).thenReturn(Optional.of(new DepartmentResult(1L, "IT", "IT", null)));
        when(positionLookup.findById(1L)).thenReturn(Optional.of(mock(PositionResult.class)));

        assertThatThrownBy(() -> contractService.transfer(10L, 1L, 1L))
                .isInstanceOf(SameDepartmentException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void transfer_TerminatedContract_Throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract expiredContract = fixedTermContract(10L, employee, LocalDate.of(2026, 5, 1));
        when(contractRepository.findById(10L)).thenReturn(Optional.of(expiredContract));
        when(departmentLookup.findById(2L)).thenReturn(Optional.of(new DepartmentResult(2L, "Sales", "SLS", null)));

        assertThatThrownBy(() -> contractService.transfer(10L, 2L, null))
                .isInstanceOf(EmploymentContractAlreadyTerminatedException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void transfer_ContractNotFound_Throws() {
        when(contractRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.transfer(99L, 2L, 3L))
                .isInstanceOf(EmploymentContractNotFoundException.class);

        verifyNoInteractions(departmentLookup, positionLookup);
    }

    @Test
    void transfer_DepartmentNotFound_Throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.transfer(10L, 99L, null))
                .isInstanceOf(EmployeeInvalidDepartmentException.class);

        verify(contractRepository, never()).save(any());
    }

    @Test
    void transfer_PositionNotFound_Throws() {
        Employee employee = employee(1L, "T-001");
        EmploymentContract contract = contract(10L, employee);
        when(contractRepository.findById(10L)).thenReturn(Optional.of(contract));
        when(departmentLookup.findById(2L)).thenReturn(Optional.of(new DepartmentResult(2L, "Sales", "SLS", null)));
        when(positionLookup.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> contractService.transfer(10L, 2L, 99L))
                .isInstanceOf(EmployeeInvalidPositionException.class);

        verify(contractRepository, never()).save(any());
    }
}
