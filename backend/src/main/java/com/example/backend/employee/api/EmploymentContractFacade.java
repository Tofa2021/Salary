package com.example.backend.employee.api;

import com.example.backend.employee.api.dto.CreateEmploymentContractCommand;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.api.dto.UpdateEmploymentContractCommand;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface EmploymentContractFacade {
    EmploymentContractResult create(CreateEmploymentContractCommand request);

    EmploymentContractResult getById(Long id);

    Optional<EmploymentContractResult> findById(Long id);

    List<EmploymentContractResult> findByEmployee(Long employeeId);

    EmploymentContractResult findActiveMainOnDate(Long employeeId, LocalDate date);

    EmploymentContractResult update(Long id, UpdateEmploymentContractCommand request);

    EmploymentContractResult terminate(Long id, LocalDate terminationDate);

    EmploymentContractResult extend(Long id, LocalDate newEndDate);

    EmploymentContractResult promoteToMainJob(Long contractId, LocalDate effectiveDate);

    void delete(Long id);

    EmploymentContractResult transfer(Long contractId, Long newDepartmentId, Long newPositionId);

    List<EmploymentContractResult> findExpiring(int days);
}
