package com.example.backend.payroll.domain.base.rate;

import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.payroll.domain.shared.model.RateType;

import java.math.BigDecimal;

public class CommissionRateStrategy implements RateCalculationStrategy {
    @Override
    public RateType supports() {
        return RateType.COMMISSION;
    }

    @Override
    public Money baseAmount(Money amount, RateCalculationContext context) {
        if (context == null || context.sales() == null || context.sales().amount() == null) {
            return Money.zero(amount.currency());
        }
        return context.sales().amount().multiply(Percentage.of(amount.amount()));
    }

    @Override
    public Money hourlyRate(Money amount, BigDecimal normHours) {
        return Money.zero(amount.currency());
    }
}
