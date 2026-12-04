package com.example.backend.employee.application.service;

import com.example.backend.department.api.DepartmentLookup;
import com.example.backend.employee.api.dto.CreateEmploymentContractCommand;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.api.dto.UpdateEmploymentContractCommand;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidDepartmentException;
import com.example.backend.employee.domain.exception.employee.EmployeeInvalidPositionException;
import com.example.backend.employee.domain.exception.employee.EmployeeNotFoundException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractNotFoundException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractNumberAlreadyExistsException;
import com.example.backend.employee.domain.exception.employmentcontract.InvalidEmploymentContractPeriodException;
import com.example.backend.employee.domain.model.ContractType;
import com.example.backend.employee.domain.model.Employee;
import com.example.backend.employee.domain.model.EmploymentContract;
import com.example.backend.employee.domain.model.EmploymentType;
import com.example.backend.employee.domain.policy.MainJobPolicy;
import com.example.backend.employee.domain.port.EmployeeRepository;
import com.example.backend.employee.domain.port.EmploymentContractRepository;
import com.example.backend.position.api.PositionLookup;
import com.example.backend.shared.model.PaymentSystem;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@RequiredArgsConstructor
public class EmploymentContractService {
    private final EmploymentContractRepository employmentContractRepository;
    private final EmployeeRepository employeeRepository;
    private final DepartmentLookup departmentLookup;
    private final PositionLookup positionLookup;
    private final MainJobPolicy mainJobPolicy;
    private final Clock clock;

    public EmploymentContractResult create(CreateEmploymentContractCommand command) {
        EmploymentContract contract = EmploymentContract.create(
                command.employeeId(),
                command.departmentId(),
                command.positionId(),
                command.contractNumber(),
                command.startDate(),
                command.endDate(),
                ContractType.from(command.contractType()),
                EmploymentType.from(command.employmentType()),
                command.paymentSystem(),
                command.rateAmount(),
                command.workHoursPerWeek(),
                command.mainJob()
        );

        Long employeeId = command.employeeId();
        Employee employee = employeeRepository.findById(employeeId)
                .orElseThrow(() -> new EmployeeNotFoundException(employeeId));
        employee.ensureNotDismissed();

        if (contract.getStartDate().isBefore(employee.getHireDate())) {
            throw new InvalidEmploymentContractPeriodException(employee.getHireDate(), contract.getStartDate());
        }

        if (employmentContractRepository.existsByContractNumber(contract.getContractNumber())) {
            throw new EmploymentContractNumberAlreadyExistsException(contract.getContractNumber());
        }

        validateDepartmentAndPosition(contract.getDepartmentId(), contract.getPositionId());

        if (contract.isMainJob()) {
            List<EmploymentContract> overlappingMainContracts = employmentContractRepository.findOverlappingMainJobs(
                    employeeId, null, contract.getStartDate(), contract.getEffectiveEndDate()
            );
            mainJobPolicy.ensureNoOverlappingMainJob(
                    contract, contract.getStartDate(), contract.getEffectiveEndDate(), true, overlappingMainContracts
            );
        }

        EmploymentContract saved = employmentContractRepository.save(contract);
        return toResult(saved, today());
    }

    public EmploymentContractResult getById(Long id) {
        return toResult(findById(id), today());
    }

    public Optional<EmploymentContractResult> findByIdOptional(Long id) {
        return employmentContractRepository.findById(id).map(contract -> toResult(contract, today()));
    }

    public List<EmploymentContractResult> findByEmployee(Long employeeId) {
        if (!employeeRepository.existsById(employeeId)) {
            throw new EmployeeNotFoundException(employeeId);
        }
        LocalDate today = today();
        return employmentContractRepository.findByEmployeeId(employeeId).stream()
                .map(contract -> toResult(contract, today))
                .toList();
    }

    public EmploymentContractResult findActiveMainOnDate(Long employeeId, LocalDate date) {
        EmploymentContract contract = employmentContractRepository.findActiveMainOnDate(employeeId, date)
                .orElseThrow(() -> new EmploymentContractNotFoundException(
                        "No active main contract for employee " + employeeId + " on " + date));
        return toResult(contract, date);
    }

    public List<EmploymentContractResult> findAllByIds(List<Long> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        return employmentContractRepository.findAllByIds(ids).stream()
                .map(contract -> toResult(contract, today()))
                .toList();
    }

    public EmploymentContractResult update(Long id, UpdateEmploymentContractCommand command) {
        EmploymentContract contract = findById(id);

        BigDecimal rateAmount = command.rateAmount() != null ? command.rateAmount() : contract.getRateAmount();
        PaymentSystem paymentSystem = command.paymentSystem() != null ? command.paymentSystem() : contract.getPaymentSystem();
        contract.changeRate(paymentSystem, rateAmount);

        if (command.workHoursPerWeek() != null) {
            contract.changeWorkHours(command.workHoursPerWeek());
        }
        if (command.employmentType() != null) {
            contract.changeEmploymentType(EmploymentType.from(command.employmentType()), today());
        }

        EmploymentContract saved = employmentContractRepository.save(contract);
        return toResult(saved, today());
    }

    public EmploymentContractResult transfer(Long contractId, Long newDepartmentId, Long newPositionId) {
        EmploymentContract contract = findById(contractId);
        validateDepartmentAndPosition(newDepartmentId, newPositionId);
        contract.transferTo(newDepartmentId, newPositionId, today());
        EmploymentContract saved = employmentContractRepository.save(contract);
        return toResult(saved, today());
    }

    public EmploymentContractResult terminate(Long id, LocalDate terminationDate) {
        EmploymentContract contract = findById(id);
        contract.terminate(terminationDate);
        EmploymentContract saved = employmentContractRepository.save(contract);
        return toResult(saved, today());
    }

    public EmploymentContractResult extend(Long id, LocalDate newEndDate) {
        EmploymentContract contract = findById(id);
        contract.extend(newEndDate);

        if (contract.isMainJob()) {
            List<EmploymentContract> overlappingMainContracts = employmentContractRepository.findOverlappingMainJobs(
                    contract.getEmployeeId(), contract.getId(), contract.getStartDate(), contract.getEffectiveEndDate()
            );
            mainJobPolicy.ensureNoOverlappingMainJob(
                    contract, contract.getStartDate(), contract.getEffectiveEndDate(), true, overlappingMainContracts
            );
        }

        EmploymentContract saved = employmentContractRepository.save(contract);
        return toResult(saved, today());
    }

    public void delete(Long id) {
        employmentContractRepository.delete(findById(id));
    }

    public List<EmploymentContractResult> findExpiring(int days) {
        if (days < 0) {
            throw new IllegalArgumentException("days must be >= 0");
        }
        LocalDate today = today();
        LocalDate to = today.plusDays(days);
        return employmentContractRepository.findExpiring(today, to).stream()
                .map(c -> toResult(c, today))
                .toList();
    }

    public EmploymentContractResult promoteToMainJob(Long contractId, LocalDate effectiveDate) {
        EmploymentContract contract = findById(contractId);
        LocalDate targetDate = effectiveDate != null ? effectiveDate : today();
        contract.promoteToMainJob(targetDate);

        List<EmploymentContract> overlappingMainContracts = employmentContractRepository.findOverlappingMainJobs(
                contract.getEmployeeId(), contract.getId(), contract.getStartDate(), contract.getEffectiveEndDate()
        );
        mainJobPolicy.ensureNoOverlappingMainJob(
                contract, contract.getStartDate(), contract.getEffectiveEndDate(), true, overlappingMainContracts
        );

        EmploymentContract saved = employmentContractRepository.save(contract);
        return toResult(saved, today());
    }

    private void validateDepartmentAndPosition(Long departmentId, Long positionId) {
        if (departmentId != null && departmentLookup.findById(departmentId).isEmpty()) {
            throw new EmployeeInvalidDepartmentException(departmentId);
        }
        if (positionId != null && positionLookup.findById(positionId).isEmpty()) {
            throw new EmployeeInvalidPositionException(positionId);
        }
    }

    private EmploymentContract findById(Long id) {
        return employmentContractRepository.findById(id)
                .orElseThrow(() -> new EmploymentContractNotFoundException(id));
    }

    private EmploymentContractResult toResult(EmploymentContract contract, LocalDate today) {
        return new EmploymentContractResult(
                contract.getId(),
                contract.getEmployeeId(),
                contract.getDepartmentId(),
                contract.getPositionId(),
                contract.getContractNumber(),
                contract.getStartDate(),
                contract.getEndDate(),
                contract.getTerminationDate(),
                contract.getContractType(),
                contract.getEmploymentType(),
                contract.getPaymentSystem(),
                contract.getRateAmount(),
                contract.getWorkHoursPerWeek(),
                contract.isMainJob(),
                contract.isActiveOnDate(today)
        );
    }

    private LocalDate today() {
        return LocalDate.now(clock);
    }

    public boolean existsByPositionId(Long id) {
        return employmentContractRepository.existsByPositionId(id);
    }
}
