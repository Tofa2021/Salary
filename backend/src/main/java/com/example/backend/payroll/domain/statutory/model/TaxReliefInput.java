package com.example.backend.payroll.domain.statutory.model;

import com.example.backend.payroll.domain.shared.model.Money;

import java.math.BigDecimal;
import java.util.Currency;

public record TaxReliefInput(
        Money selfDeduction,
        Money selfDeductionMaxIncome,
        boolean selfDeductionStrictLess,
        int childrenCount,
        Money perChildDeduction,
        Money otherDeductions
) {
    public static TaxReliefInput none(Currency currency) {
        Money zero = Money.zero(currency);
        return new TaxReliefInput(zero, null, false, 0, zero, zero);
    }

    private static void validateCurrency(Money value, Currency expected, String fieldName) {
        if (!value.currency().equals(expected)) {
            throw new IllegalArgumentException(fieldName + " currency must match gross currency");
        }
    }

    public Money totalMonthlyRelief(Money gross, Currency currency) {
        Money zero = Money.zero(currency);
        Money total = zero;

        if (selfDeduction != null && !selfDeduction.isZero()) {
            validateCurrency(selfDeduction, currency, "selfDeduction");
            if (isSelfDeductionEligible(gross, currency)) {
                total = total.add(selfDeduction);
            }
        }

        if (childrenCount > 0 && perChildDeduction != null && !perChildDeduction.isZero()) {
            validateCurrency(perChildDeduction, currency, "perChildDeduction");
            total = total.add(perChildDeduction.multiply(new BigDecimal(childrenCount)));
        }

        if (otherDeductions != null && !otherDeductions.isZero()) {
            validateCurrency(otherDeductions, currency, "otherDeductions");
            total = total.add(otherDeductions);
        }

        return gross.isGreaterThan(total) ? total : gross;
    }

    private boolean isSelfDeductionEligible(Money gross, Currency currency) {
        if (selfDeductionMaxIncome == null) {
            return true;
        }
        validateCurrency(selfDeductionMaxIncome, currency, "selfDeductionMaxIncome");
        return selfDeductionStrictLess
                ? selfDeductionMaxIncome.isGreaterThan(gross)
                : !gross.isGreaterThan(selfDeductionMaxIncome);
    }
}
