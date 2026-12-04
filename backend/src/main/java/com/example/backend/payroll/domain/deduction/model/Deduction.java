package com.example.backend.payroll.domain.deduction.model;

import com.example.backend.payroll.domain.deduction.exception.InvalidDeductionException;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import lombok.Getter;

import java.time.LocalDate;

@Getter
public class Deduction {
    private Long id;
    private Long contractId;
    private DeductionType type;
    private String description;
    private Percentage percentage;
    private Money fixedAmount;
    private DeductionBase base;
    private DateRange validPeriod;

    private Deduction() {
    }

    public static Deduction create(
            Long contractId,
            DeductionType type,
            String description,
            Percentage percentage,
            Money fixedAmount,
            DeductionBase base,
            DateRange validPeriod
    ) {
        if (contractId == null) {
            throw new InvalidDeductionException("contractId is required");
        }
        if (type == null) {
            throw new InvalidDeductionException("type is required");
        }
        if (validPeriod == null) {
            throw new InvalidDeductionException("validPeriod is required");
        }
        validateAmountConfig(percentage, fixedAmount, base);

        Deduction deduction = new Deduction();
        deduction.contractId = contractId;
        deduction.type = type;
        deduction.description = description;
        deduction.percentage = percentage;
        deduction.fixedAmount = fixedAmount;
        deduction.base = base;
        deduction.validPeriod = validPeriod;
        return deduction;
    }

    public static Deduction rehydrate(
            Long id, Long contractId, DeductionType type, String description,
            Percentage percentage, Money fixedAmount, DeductionBase deductionBase,
            DateRange validPeriod
    ) {
        Deduction deduction = new Deduction();
        deduction.id = id;
        deduction.contractId = contractId;
        deduction.type = type;
        deduction.description = description;
        deduction.percentage = percentage;
        deduction.fixedAmount = fixedAmount;
        deduction.base = deductionBase;
        deduction.validPeriod = validPeriod;
        return deduction;
    }

    private static void validateAmountConfig(
            Percentage percentage,
            Money fixedAmount,
            DeductionBase base
    ) {
        if (percentage == null && fixedAmount == null) {
            throw new InvalidDeductionException("percentage or fixedAmount is required");
        }
        if (percentage != null && fixedAmount != null) {
            throw new InvalidDeductionException("only one of percentage or fixedAmount is allowed");
        }
        if (percentage != null && base == null) {
            throw new InvalidDeductionException("base is required for percentage deduction");
        }
        if (fixedAmount != null && fixedAmount.isNegative()) {
            throw new InvalidDeductionException("fixedAmount must not be negative");
        }
    }

    public boolean appliesTo(LocalDate date) {
        return date != null && validPeriod.contains(date);
    }

    public void changeValue(DeductionType type, String description, Percentage percentage, Money fixedAmount, DeductionBase base) {
        if (type == null) {
            throw new InvalidDeductionException("type is required");
        }
        validateAmountConfig(percentage, fixedAmount, base);
        this.type = type;
        this.description = description;
        this.percentage = percentage;
        this.fixedAmount = fixedAmount;
        this.base = base;
    }

    public void changePeriod(DateRange validPeriod) {
        if (validPeriod == null) {
            throw new InvalidDeductionException("validPeriod is required");
        }
        this.validPeriod = validPeriod;
    }
}
