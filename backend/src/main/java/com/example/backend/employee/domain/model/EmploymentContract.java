package com.example.backend.employee.domain.model;

import com.example.backend.employee.domain.exception.employee.SameDepartmentException;
import com.example.backend.employee.domain.exception.employmentcontract.EmploymentContractAlreadyTerminatedException;
import com.example.backend.employee.domain.exception.employmentcontract.ExtendEmploymentContractException;
import com.example.backend.employee.domain.exception.employmentcontract.InvalidEmploymentContractPeriodException;
import com.example.backend.shared.model.PaymentSystem;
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
    private LocalDate terminationDate;

    private ContractType contractType;
    private EmploymentType employmentType;

    private PaymentSystem paymentSystem;
    private BigDecimal rateAmount;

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
            PaymentSystem paymentSystem,
            BigDecimal rateAmount,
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
        contract.changeRate(paymentSystem, rateAmount);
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
            LocalDate terminationDate,
            ContractType contractType,
            EmploymentType employmentType,
            PaymentSystem paymentSystem,
            BigDecimal rateAmount,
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
        contract.terminationDate = terminationDate;
        contract.contractType = contractType;
        contract.employmentType = employmentType;
        contract.paymentSystem = paymentSystem;
        contract.rateAmount = rateAmount;
        contract.workHoursPerWeek = workHoursPerWeek;
        contract.mainJob = mainJob;
        return contract;
    }

    public void changePeriod(LocalDate newEnd) {
        ensureNotTerminated();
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
        if (this.terminationDate != null) {
            throw new EmploymentContractAlreadyTerminatedException(id);
        }
        if (endDate != null && !endDate.isAfter(date)) {
            throw new EmploymentContractAlreadyTerminatedException(id);
        }
        if (date.isBefore(startDate)) {
            throw new InvalidEmploymentContractPeriodException(startDate, date);
        }
        this.terminationDate = date;
    }

    public void extend(LocalDate newEnd) {
        ensureNotTerminated();
        if (contractType == ContractType.INDEFINITE) {
            throw new ExtendEmploymentContractException("Cannot extend indefinite contract");
        }
        if (newEnd == null) {
            throw new ExtendEmploymentContractException("New end date is required");
        }
        if (newEnd.isBefore(startDate)) {
            throw new InvalidEmploymentContractPeriodException(startDate, newEnd);
        }
        if (this.endDate == null || !newEnd.isAfter(this.endDate)) {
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

    public void changeRate(PaymentSystem paymentSystem, BigDecimal rateAmount) {
        ensureNotTerminated();
        if (paymentSystem == null) {
            throw new IllegalArgumentException("paymentSystem is required");
        }
        if (rateAmount == null || rateAmount.compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("rateAmount must be > 0");
        }
        if (paymentSystem == PaymentSystem.COMMISSION && rateAmount.compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new IllegalArgumentException("commission percent cannot exceed 100");
        }
        this.paymentSystem = paymentSystem;
        this.rateAmount = rateAmount;
    }

    public void changeWorkHours(int hours) {
        ensureNotTerminated();
        if (hours <= 0 || hours > 168) {
            throw new IllegalArgumentException("workHoursPerWeek must be between 1 and 168");
        }
        this.workHoursPerWeek = hours;
    }

    public LocalDate getEffectiveEndDate() {
        if (terminationDate != null && (endDate == null || terminationDate.isBefore(endDate))) {
            return terminationDate;
        }
        return endDate;
    }

    public boolean isActiveOnDate(LocalDate date) {
        LocalDate effectiveEnd = getEffectiveEndDate();
        return !startDate.isAfter(date) && (effectiveEnd == null || !effectiveEnd.isBefore(date));
    }

    private void ensureNotTerminated() {
        if (terminationDate != null) {
            throw new EmploymentContractAlreadyTerminatedException(id);
        }
    }

    private void ensureActiveOn(LocalDate date) {
        if (date != null && !isActiveOnDate(date)) {
            throw new EmploymentContractAlreadyTerminatedException(id);
        }
    }
}
