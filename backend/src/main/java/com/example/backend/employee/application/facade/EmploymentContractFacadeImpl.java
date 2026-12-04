package com.example.backend.employee.application.facade;

import com.example.backend.employee.api.EmploymentContractFacade;
import com.example.backend.employee.api.dto.CreateEmploymentContractCommand;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.api.dto.UpdateEmploymentContractCommand;
import com.example.backend.employee.application.service.EmploymentContractService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EmploymentContractFacadeImpl implements EmploymentContractFacade {
    private final EmploymentContractService employmentContractService;

    @Override
    @Transactional
    public EmploymentContractResult create(CreateEmploymentContractCommand command) {
        return employmentContractService.create(command);
    }

    @Override
    public EmploymentContractResult getById(Long id) {
        return employmentContractService.getById(id);
    }

    @Override
    public Optional<EmploymentContractResult> findById(Long id) {
        return employmentContractService.findByIdOptional(id);
    }

    @Override
    public List<EmploymentContractResult> findByEmployee(Long employeeId) {
        return employmentContractService.findByEmployee(employeeId);
    }

    @Override
    public EmploymentContractResult findActiveMainOnDate(Long employeeId, LocalDate date) {
        return employmentContractService.findActiveMainOnDate(employeeId, date);
    }

    @Override
    @Transactional
    public EmploymentContractResult update(Long id, UpdateEmploymentContractCommand command) {
        return employmentContractService.update(id, command);
    }

    @Override
    @Transactional
    public EmploymentContractResult transfer(Long contractId, Long newDepartmentId, Long newPositionId) {
        return employmentContractService.transfer(contractId, newDepartmentId, newPositionId);
    }

    @Override
    @Transactional
    public EmploymentContractResult terminate(Long id, LocalDate terminationDate) {
        return employmentContractService.terminate(id, terminationDate);
    }

    @Override
    @Transactional
    public EmploymentContractResult extend(Long id, LocalDate newEndDate) {
        return employmentContractService.extend(id, newEndDate);
    }

    @Override
    @Transactional
    public EmploymentContractResult promoteToMainJob(Long contractId, LocalDate effectiveDate) {
        return employmentContractService.promoteToMainJob(contractId, effectiveDate);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        employmentContractService.delete(id);
    }

    @Override
    public List<EmploymentContractResult> findExpiring(int days) {
        return employmentContractService.findExpiring(days);
    }
}
