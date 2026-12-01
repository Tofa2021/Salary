package com.example.backend.payroll.domain.accrual.model;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
public class BonusRule {
    private Long id;
    private String name;
    private BonusType type;
    private BonusPeriodicity periodicity;
    private Money fixedAmount;
    private Percentage percentage;
    private BigDecimal ratePerUnit;
    private Long contractId;
    private Long positionId;
    private LocalDate validFrom;
    private LocalDate validTo;

    private BonusRule() {
    }

    public static BonusRule create(
            String name,
            BonusType type,
            BonusPeriodicity periodicity,
            Money fixedAmount,
            Percentage percentage,
            BigDecimal ratePerUnit,
            Long contractId,
            Long positionId,
            LocalDate validFrom,
            LocalDate validTo
    ) {
        if (name == null || name.isBlank()) {
            throw new InvalidBonusRuleException("name is required");
        }
        if (type == null) {
            throw new InvalidBonusRuleException("type is required");
        }
        if (periodicity == null) {
            throw new InvalidBonusRuleException("periodicity is required");
        }
        if (validFrom == null) {
            throw new InvalidBonusRuleException("validFrom is required");
        }
        if (validTo != null && validTo.isBefore(validFrom)) {
            throw new InvalidBonusRuleException("validTo cannot be before validFrom");
        }
        validateParameters(type, fixedAmount, percentage, ratePerUnit);

        BonusRule rule = new BonusRule();
        rule.name = name.trim();
        rule.type = type;
        rule.periodicity = periodicity;
        rule.fixedAmount = fixedAmount;
        rule.percentage = percentage;
        rule.ratePerUnit = ratePerUnit;
        rule.contractId = contractId;
        rule.positionId = positionId;
        rule.validFrom = validFrom;
        rule.validTo = validTo;
        return rule;
    }

    public static BonusRule rehydrate(
            Long id,
            String name,
            BonusType type,
            BonusPeriodicity periodicity,
            Money fixedAmount,
            Percentage percentage,
            BigDecimal ratePerUnit,
            Long contractId,
            Long positionId,
            LocalDate validFrom,
            LocalDate validTo
    ) {
        BonusRule rule = new BonusRule();
        rule.id = id;
        rule.name = name;
        rule.type = type;
        rule.periodicity = periodicity;
        rule.fixedAmount = fixedAmount;
        rule.percentage = percentage;
        rule.ratePerUnit = ratePerUnit;
        rule.contractId = contractId;
        rule.positionId = positionId;
        rule.validFrom = validFrom;
        rule.validTo = validTo;
        return rule;
    }

    private static void validateParameters(
            BonusType type,
            Money fixedAmount,
            Percentage percentage,
            BigDecimal ratePerUnit
    ) {
        switch (type) {
            case FIXED -> {
                if (fixedAmount == null || fixedAmount.isNegative()) {
                    throw new InvalidBonusRuleException("valid fixedAmount is required for FIXED bonus");
                }
            }
            case PERCENT_BASE, PERCENT_GROSS -> {
                if (percentage == null) {
                    throw new InvalidBonusRuleException("percentage is required for percentage bonus");
                }
            }
            case PER_UNIT, PERCENT_SALES -> {
                if (ratePerUnit == null || ratePerUnit.compareTo(BigDecimal.ZERO) <= 0) {
                    throw new InvalidBonusRuleException("ratePerUnit must be > 0");
                }
            }
        }
    }

    public boolean appliesToPeriod(DateRange period) {
        if (period == null || !period.overlaps(new DateRange(validFrom, validTo))) {
            return false;
        }
        return periodicity.appliesTo(period.start(), period.end(), validFrom);
    }

//    public void update(
//            String name,
//            BonusType type,
//            BonusPeriodicity periodicity,
//            Percentage percentage,
//            Money fixedAmount,
//            BigDecimal ratePerUnit,
//            Long positionId,
//            Long employeeId,
//            DateRange validPeriod
//    ) {
//        validate(name, type, periodicity, percentage, fixedAmount, ratePerUnit, positionId, employeeId, validPeriod);
//        applyFields(name, type, periodicity, percentage, fixedAmount, ratePerUnit, positionId, employeeId, validPeriod);
//    }
//
//    public void changeValue(BonusType type, Percentage percentage, Money fixedAmount, BigDecimal ratePerUnit) {
//        validate(this.name, type, this.periodicity, percentage, fixedAmount, ratePerUnit, this.positionId, this.employeeId, this.validPeriod);
//        this.type = type;
//        this.percentage = percentage;
//        this.fixedAmount = fixedAmount;
//        this.ratePerUnit = ratePerUnit;
//    }
//
//    public void changePeriodicity(BonusPeriodicity periodicity) {
//        if (periodicity == null) {
//            throw new InvalidBonusRuleException("periodicity must not be null");
//        }
//        this.periodicity = periodicity;
//    }
//
//    public void rename(String name) {
//        if (name == null || name.isBlank()) {
//            throw new InvalidBonusRuleException("name must not be blank");
//        }
//        this.name = name;
//    }
//
//    public void changeValidPeriod(DateRange validPeriod) {
//        if (validPeriod == null) {
//            throw new InvalidBonusRuleException("validPeriod is required");
//        }
//        this.validPeriod = validPeriod;
//    }
//
//    public void bindToPosition(Long positionId) {
//        if (positionId == null) {
//            throw new InvalidBonusRuleException("positionId is required");
//        }
//        this.positionId = positionId;
//        this.employeeId = null;
//    }
//
//    public void bindToEmployee(Long employeeId) {
//        if (employeeId == null) {
//            throw new InvalidBonusRuleException("employeeId is required");
//        }
//        this.employeeId = employeeId;
//        this.positionId = null;
//    }
//
//    public boolean isActiveOn(LocalDate date) {
//        return validPeriod.contains(date);
//    }
//
//    public boolean isApplicableForPeriod(LocalDate periodStart, LocalDate periodEnd) {
//        return isActiveOn(periodEnd) && periodicity.appliesTo(periodStart, periodEnd, validPeriod.start());
//    }
}
