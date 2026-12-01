package com.example.backend.payroll.domain.accrual.policy;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;

import java.math.BigDecimal;

public class NightShiftPolicy {
    private final Percentage nightRate;

    public NightShiftPolicy(Percentage nightRate) {
        if (nightRate == null) {
            throw new InvalidBonusRuleException("nightRate must not be null");
        }
        this.nightRate = nightRate;
    }

    public Money calculate(Money hourlyRate, BigDecimal nightHours) {
        if (hourlyRate == null) {
            throw new InvalidBonusRuleException("hourlyRate must not be null");
        }
        if (nightHours == null) {
            throw new InvalidBonusRuleException("nightHours must not be null");
        }
        if (nightHours.compareTo(BigDecimal.ZERO) <= 0) {
            return Money.zero(hourlyRate.currency());
        }
        return hourlyRate.multiply(nightHours).multiply(nightRate);
    }
}
