package com.example.backend.payroll.domain.statutory.policy;

import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.statutory.exception.InvalidStatutoryRateException;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.model.TaxScale;

import java.util.Currency;

public class IncomeTaxPolicy {
    public Money calculate(Money gross, StatutoryRate statutoryRate) {
        if (gross == null) {
            throw new InvalidStatutoryRateException("gross is required");
        }
        if (statutoryRate == null) {
            throw new InvalidStatutoryRateException("statutoryRate is required");
        }

        Money taxableBase = computeTaxableBase(gross, statutoryRate.getThreshold());
        return taxableBase.multiply(statutoryRate.getRate());
    }

    public Money calculate(Money gross, TaxScale scale) {
        return calculate(gross, scale, null);
    }

    public Money calculate(Money gross, TaxScale scale, Money threshold) {
        if (gross == null) {
            throw new InvalidStatutoryRateException("gross is required");
        }
        if (scale == null) {
            throw new InvalidStatutoryRateException("scale is required");
        }

        Money taxableBase = computeTaxableBase(gross, threshold);
        return scale.calculateTax(taxableBase);
    }

    private Money computeTaxableBase(Money gross, Money threshold) {
        Currency currency = gross.currency();
        if (threshold == null) {
            return gross;
        }
        if (!threshold.currency().equals(currency)) {
            throw new InvalidStatutoryRateException("threshold currency must match gross currency");
        }
        return gross.isGreaterThan(threshold) ? gross.subtract(threshold) : Money.zero(currency);
    }
}
