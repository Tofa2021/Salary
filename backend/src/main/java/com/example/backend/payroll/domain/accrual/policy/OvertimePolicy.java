package com.example.backend.payroll.domain.accrual.policy;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.shared.model.Money;

import java.math.BigDecimal;

public class OvertimePolicy {
    private static final BigDecimal TWO_HOURS_THRESHOLD = BigDecimal.valueOf(2);
    private final BigDecimal firstTwoSurchargeMultiplier;
    private final BigDecimal subsequentSurchargeMultiplier;

    public OvertimePolicy(BigDecimal firstTwoSurchargeMultiplier, BigDecimal subsequentSurchargeMultiplier) {
        if (firstTwoSurchargeMultiplier == null || firstTwoSurchargeMultiplier.signum() <= 0) {
            throw new InvalidBonusRuleException("firstTwoSurchargeMultiplier must be > 0");
        }
        if (subsequentSurchargeMultiplier == null || subsequentSurchargeMultiplier.signum() <= 0) {
            throw new InvalidBonusRuleException("subsequentSurchargeMultiplier must be > 0");
        }
        this.firstTwoSurchargeMultiplier = firstTwoSurchargeMultiplier;
        this.subsequentSurchargeMultiplier = subsequentSurchargeMultiplier;
    }

    public Money calculateFirstTwo(Money hourlyRate, BigDecimal hours) {
        return calculateForHours(hourlyRate, hours, firstTwoSurchargeMultiplier);
    }

    public Money calculateSubsequent(Money hourlyRate, BigDecimal hours) {
        return calculateForHours(hourlyRate, hours, subsequentSurchargeMultiplier);
    }

    private Money calculateForHours(Money hourlyRate, BigDecimal hours, BigDecimal multiplier) {
        if (hourlyRate == null || hours == null) {
            throw new InvalidBonusRuleException("hourlyRate and hours are required");
        }
        if (hours.signum() <= 0) {
            return Money.zero(hourlyRate.currency());
        }
        return hourlyRate.multiply(hours).multiply(multiplier);
    }
}
