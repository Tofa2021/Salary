package com.example.backend.employee.domain.model;

import com.example.backend.employee.domain.exception.employee.SameDepartmentException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractAlreadyTerminatedException;
import com.example.backend.employee.domain.exception.employmentcontract.ExtendEmploymentContractException;
import com.example.backend.employee.domain.exception.employmentcontract.InvalidEmploymentContractPeriodException;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@NoArgsConstructor
public class EmploymentContract {
    private Long id;
    private Long employeeId;

    private Long departmentId;
    private Long positionId;

    private String contractNumber;
    private LocalDate startDate;
    private LocalDate endDate;

    private ContractType contractType;
    private EmploymentType employmentType;

    private BigDecimal baseSalary;
    private BigDecimal hourlyRate;

    private int workHoursPerWeek;
    private boolean mainJob;

    public static EmploymentContract create(
            Long employeeId,
            Long departmentId,
            Long positionId,
            String contractNumber,
            LocalDate startDate,
            LocalDate endDate,
            ContractType contractType,
            EmploymentType employmentType,
            BigDecimal baseSalary,
            BigDecimal hourlyRate,
            int workHoursPerWeek,
            boolean mainJob
    ) {
        if (employeeId == null) {
            throw new IllegalArgumentException("employeeId is required");
        }
        if (contractNumber == null || contractNumber.isBlank()) {
            throw new IllegalArgumentException("contractNumber is required");
        }
        if (startDate == null) {
            throw new IllegalArgumentException("startDate is required");
        }
        if (contractType == null) {
            throw new IllegalArgumentException("contractType is required");
        }
        if (employmentType == null) {
            throw new IllegalArgumentException("employmentType is required");
        }

        EmploymentContract contract = new EmploymentContract();
        contract.employeeId = employeeId;
        contract.departmentId = departmentId;
        contract.positionId = positionId;
        contract.contractNumber = contractNumber;
        contract.startDate = startDate;
        contract.contractType = contractType;
        contract.employmentType = employmentType;
        contract.mainJob = mainJob;

        contract.changePeriod(endDate);
        contract.changeSalary(baseSalary, hourlyRate);
        contract.changeWorkHours(workHoursPerWeek);
        return contract;
    }

    public static EmploymentContract rehydrate(
            Long id,
            Long employeeId,
            Long departmentId,
            Long positionId,
            String contractNumber,
            LocalDate startDate,
            LocalDate endDate,
            ContractType contractType,
            EmploymentType employmentType,
            BigDecimal baseSalary,
            BigDecimal hourlyRate,
            int workHoursPerWeek,
            boolean mainJob
    ) {
        EmploymentContract contract = new EmploymentContract();
        contract.id = id;
        contract.employeeId = employeeId;
        contract.departmentId = departmentId;
        contract.positionId = positionId;
        contract.contractNumber = contractNumber;
        contract.startDate = startDate;
        contract.endDate = endDate;
        contract.contractType = contractType;
        contract.employmentType = employmentType;
        contract.baseSalary = baseSalary;
        contract.hourlyRate = hourlyRate;
        contract.workHoursPerWeek = workHoursPerWeek;
        contract.mainJob = mainJob;
        return contract;
    }

    public void changePeriod(LocalDate newEnd) {
        if (contractType == ContractType.INDEFINITE && newEnd != null) {
            throw new InvalidEmploymentContractPeriodException(startDate, newEnd);
        }
        if ((contractType == ContractType.FIXED_TERM || contractType == ContractType.CONTRACT) && newEnd == null) {
            throw new InvalidEmploymentContractPeriodException(startDate, null);
        }
        if (newEnd != null && newEnd.isBefore(startDate)) {
            throw new InvalidEmploymentContractPeriodException(startDate, newEnd);
        }
        this.endDate = newEnd;
    }

    public void terminate(LocalDate date) {
        if (date == null) {
            throw new IllegalArgumentException("terminationDate is required");
        }
        if (endDate != null && !endDate.isAfter(date)) {
            throw new EmploymentContractAlreadyTerminatedException(id);
        }
        if (date.isBefore(startDate)) {
            throw new InvalidEmploymentContractPeriodException(startDate, date);
        }
        this.endDate = date;
    }

    public void extend(LocalDate newEnd) {
        if (contractType == ContractType.INDEFINITE) {
            throw new ExtendEmploymentContractException("Cannot extend indefinite contract");
        }
        if (newEnd == null) {
            throw new ExtendEmploymentContractException("New end date is required");
        }
        if (newEnd.isBefore(startDate)) {
            throw new InvalidEmploymentContractPeriodException(startDate, newEnd);
        }
        if (this.endDate != null && !newEnd.isAfter(this.endDate)) {
            throw new ExtendEmploymentContractException("New end date must be after current end date");
        }
        this.endDate = newEnd;
    }

    public void transferTo(Long newDepartmentId, Long newPositionId, LocalDate effectiveDate) {
        ensureActiveOn(effectiveDate);
        if (newDepartmentId == null) {
            throw new IllegalArgumentException("newDepartmentId is required");
        }
        if (newDepartmentId.equals(this.departmentId)
                && (newPositionId == null || newPositionId.equals(this.positionId))) {
            throw new SameDepartmentException(employeeId, newDepartmentId);
        }
        this.departmentId = newDepartmentId;
        if (newPositionId != null) {
            this.positionId = newPositionId;
        }
    }

    public void changeEmploymentType(EmploymentType type, LocalDate effectiveDate) {
        ensureActiveOn(effectiveDate);
        if (type == null) {
            throw new IllegalArgumentException("employmentType is required");
        }
        this.employmentType = type;
    }

    public void promoteToMainJob(LocalDate effectiveDate) {
        ensureActiveOn(effectiveDate);
        this.mainJob = true;
    }

    public void changeSalary(BigDecimal base, BigDecimal hourly) {
        if (base == null && hourly == null) {
            throw new IllegalArgumentException("baseSalary or hourlyRate is required");
        }
        if (base != null && hourly != null) {
            throw new IllegalArgumentException("Only one of hourlyRate and baseSalary must be set");
        }
        if (base != null && base.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("baseSalary cannot be negative");
        }
        if (hourly != null && hourly.compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("hourlyRate cannot be negative");
        }
        this.baseSalary = base;
        this.hourlyRate = hourly;
    }

    public void changeWorkHours(int hours) {
        if (hours <= 0 || hours > 168) {
            throw new IllegalArgumentException("workHoursPerWeek must be between 1 and 168");
        }
        this.workHoursPerWeek = hours;
    }

    public boolean isActiveOnDate(LocalDate date) {
        return !startDate.isAfter(date) && (endDate == null || !endDate.isBefore(date));
    }

    private void ensureActiveOn(LocalDate date) {
        if (date != null && !isActiveOnDate(date)) {
            throw new EmploymentContractAlreadyTerminatedException(id);
        }
    }
}
