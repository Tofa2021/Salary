package com.example.backend.payroll.domain.accrual.policy;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.shared.model.Money;

import java.math.BigDecimal;

public class HolidayPolicy {
    private final BigDecimal multiplier;

    public HolidayPolicy(BigDecimal multiplier) {
        if (multiplier == null || multiplier.signum() <= 0) {
            throw new InvalidBonusRuleException("multiplier must be > 0");
        }
        this.multiplier = multiplier;
    }

    public Money calculate(Money hourlyRate, BigDecimal holidayHours) {
        if (hourlyRate == null) {
            throw new InvalidBonusRuleException("hourlyRate is required");
        }
        if (holidayHours == null) {
            throw new InvalidBonusRuleException("holidayHours is required");
        }
        if (holidayHours.signum() <= 0) {
            return Money.zero(hourlyRate.currency());
        }
        return hourlyRate.multiply(holidayHours).multiply(multiplier);
    }
}
