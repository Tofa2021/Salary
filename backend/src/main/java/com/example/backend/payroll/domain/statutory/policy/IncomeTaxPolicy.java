package com.example.backend.payroll.domain.statutory.policy;

import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.statutory.exception.InvalidStatutoryRateException;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.model.TaxReliefInput;

import java.util.Currency;

public class IncomeTaxPolicy {

    public Money calculate(Money gross, StatutoryRate statutoryRate) {
        return calculate(gross, statutoryRate, null);
    }

    public Money calculate(Money gross, StatutoryRate statutoryRate, TaxReliefInput reliefInput) {
        if (gross == null) {
            throw new InvalidStatutoryRateException("gross is required");
        }
        if (statutoryRate == null) {
            throw new InvalidStatutoryRateException("statutoryRate is required");
        }

        Money taxableBase = computeTaxableBase(gross, statutoryRate.getThreshold(), reliefInput);
        return taxableBase.multiply(statutoryRate.getRate());
    }

    private Money computeTaxableBase(Money gross, Money threshold, TaxReliefInput reliefInput) {
        Currency currency = gross.currency();
        Money relief = reliefInput != null
                ? reliefInput.totalMonthlyRelief(gross, currency)
                : Money.zero(currency);

        Money afterRelief = gross.isGreaterThan(relief)
                ? gross.subtract(relief)
                : Money.zero(currency);

        if (threshold == null) {
            return afterRelief;
        }
        if (!threshold.currency().equals(currency)) {
            throw new InvalidStatutoryRateException("threshold currency must match gross currency");
        }
        return afterRelief.isGreaterThan(threshold)
                ? afterRelief.subtract(threshold)
                : Money.zero(currency);
    }
}
