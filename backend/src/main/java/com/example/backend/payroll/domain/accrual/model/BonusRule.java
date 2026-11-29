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
    private Percentage percentage;
    private Money fixedAmount;
    private BigDecimal ratePerUnit;
    private Long positionId;
    private Long employeeId;
    private DateRange validPeriod;

    private BonusRule() {
    }

    public static BonusRule create(
            String name,
            BonusType type,
            BonusPeriodicity periodicity,
            Percentage percentage,
            Money fixedAmount,
            BigDecimal ratePerUnit,
            Long positionId,
            Long employeeId,
            DateRange validPeriod
    ) {
        validate(name, type, periodicity, percentage, fixedAmount, ratePerUnit, positionId, employeeId, validPeriod);

        BonusRule rule = new BonusRule();
        rule.applyFields(name, type, periodicity, percentage, fixedAmount, ratePerUnit, positionId, employeeId, validPeriod);
        return rule;
    }

    public static BonusRule rehydrate(
            Long id,
            String name,
            BonusType type,
            BonusPeriodicity periodicity,
            Percentage percentage,
            Money fixedAmount,
            BigDecimal ratePerUnit,
            Long positionId,
            Long employeeId,
            DateRange validPeriod
    ) {
        BonusRule rule = new BonusRule();
        rule.id = id;
        rule.applyFields(name, type, periodicity, percentage, fixedAmount, ratePerUnit, positionId, employeeId, validPeriod);
        return rule;
    }

    private static void validate(
            String name,
            BonusType type,
            BonusPeriodicity periodicity,
            Percentage percentage,
            Money fixedAmount,
            BigDecimal ratePerUnit,
            Long positionId,
            Long employeeId,
            DateRange validPeriod
    ) {
        if (name == null || name.isBlank()) {
            throw new InvalidBonusRuleException("name must not be blank");
        }
        if (type == null) {
            throw new InvalidBonusRuleException("type must not be null");
        }
        if (periodicity == null) {
            throw new InvalidBonusRuleException("periodicity must not be null");
        }
        if (validPeriod == null) {
            throw new InvalidBonusRuleException("validPeriod must not be null");
        }
        if ((positionId == null) == (employeeId == null)) {
            throw new InvalidBonusRuleException("Exactly one of positionId or employeeId must be set");
        }
        switch (type) {
            case PERCENT_SALARY, PERCENT_GROSS -> {
                if (percentage == null) {
                    throw new InvalidBonusRuleException("percentage required for " + type);
                }
            }
            case FIXED -> {
                if (fixedAmount == null) throw new InvalidBonusRuleException("fixedAmount required for FIXED");
            }
            case VOLUME, SALES -> {
                if (ratePerUnit == null || ratePerUnit.compareTo(BigDecimal.ZERO) <= 0) {
                    throw new InvalidBonusRuleException("ratePerUnit must be > 0");
                }
            }
        }
    }

    private void applyFields(
            String name,
            BonusType type,
            BonusPeriodicity periodicity,
            Percentage percentage,
            Money fixedAmount,
            BigDecimal ratePerUnit,
            Long positionId,
            Long employeeId,
            DateRange validPeriod
    ) {
        this.name = name;
        this.type = type;
        this.periodicity = periodicity;
        this.percentage = percentage;
        this.fixedAmount = fixedAmount;
        this.ratePerUnit = ratePerUnit;
        this.positionId = positionId;
        this.employeeId = employeeId;
        this.validPeriod = validPeriod;
    }

    public void update(
            String name,
            BonusType type,
            BonusPeriodicity periodicity,
            Percentage percentage,
            Money fixedAmount,
            BigDecimal ratePerUnit,
            Long positionId,
            Long employeeId,
            DateRange validPeriod
    ) {
        validate(name, type, periodicity, percentage, fixedAmount, ratePerUnit, positionId, employeeId, validPeriod);
        applyFields(name, type, periodicity, percentage, fixedAmount, ratePerUnit, positionId, employeeId, validPeriod);
    }

    public void changeValue(BonusType type, Percentage percentage, Money fixedAmount, BigDecimal ratePerUnit) {
        validate(this.name, type, this.periodicity, percentage, fixedAmount, ratePerUnit, this.positionId, this.employeeId, this.validPeriod);
        this.type = type;
        this.percentage = percentage;
        this.fixedAmount = fixedAmount;
        this.ratePerUnit = ratePerUnit;
    }

    public void changePeriodicity(BonusPeriodicity periodicity) {
        if (periodicity == null) {
            throw new InvalidBonusRuleException("periodicity must not be null");
        }
        this.periodicity = periodicity;
    }

    public void rename(String name) {
        if (name == null || name.isBlank()) {
            throw new InvalidBonusRuleException("name must not be blank");
        }
        this.name = name;
    }

    public void changeValidPeriod(DateRange validPeriod) {
        if (validPeriod == null) {
            throw new InvalidBonusRuleException("validPeriod is required");
        }
        this.validPeriod = validPeriod;
    }

    public void bindToPosition(Long positionId) {
        if (positionId == null) {
            throw new InvalidBonusRuleException("positionId is required");
        }
        this.positionId = positionId;
        this.employeeId = null;
    }

    public void bindToEmployee(Long employeeId) {
        if (employeeId == null) {
            throw new InvalidBonusRuleException("employeeId is required");
        }
        this.employeeId = employeeId;
        this.positionId = null;
    }

    public boolean isActiveOn(LocalDate date) {
        return validPeriod.contains(date);
    }

    public boolean isApplicableForPeriod(LocalDate periodStart, LocalDate periodEnd) {
        return isActiveOn(periodEnd) && periodicity.appliesTo(periodStart, periodEnd, validPeriod.from());
    }
}
