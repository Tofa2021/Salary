package com.example.backend.payroll.domain.statutory.model;

import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.payroll.domain.statutory.exception.InvalidTaxScaleException;

import java.util.Currency;

public record TaxBracket(
        Money lowerBound,
        Money upperBound,
        Percentage rate
) {
    public TaxBracket {
        if (lowerBound == null || rate == null) {
            throw new InvalidTaxScaleException("lowerBound and rate are required");
        }
        if (lowerBound.isNegative()) {
            throw new InvalidTaxScaleException("lowerBound must not be negative");
        }
        if (upperBound != null) {
            if (!upperBound.currency().equals(lowerBound.currency())) {
                throw new InvalidTaxScaleException("upperBound currency must match lowerBound currency");
            }
            if (!upperBound.isGreaterThan(lowerBound)) {
                throw new InvalidTaxScaleException("upperBound must be greater than lowerBound");
            }
        }
    }

    public Currency currency() {
        return lowerBound.currency();
    }

    public Money calculateTax(Money taxableBase) {
        if (taxableBase == null) {
            throw new InvalidTaxScaleException("taxableBase is required");
        }
        if (!taxableBase.currency().equals(currency())) {
            throw new InvalidTaxScaleException("taxableBase currency must match bracket currency");
        }
        if (!taxableBase.isGreaterThan(lowerBound) || taxableBase.isZero()) {
            return Money.zero(currency());
        }

        Money effectiveUpper = (upperBound != null && taxableBase.isGreaterThan(upperBound))
                ? upperBound
                : taxableBase;

        Money part = effectiveUpper.subtract(lowerBound);
        if (part.isNegative() || part.isZero()) {
            return Money.zero(currency());
        }
        return part.multiply(rate);
    }
}
