package com.example.backend.payroll.domain.base.policy;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.shared.model.PaymentSystem;

public class HourlyRateBasePayPolicy implements BasePayPolicy {
    @Override
    public PaymentSystem supportedSystem() {
        return PaymentSystem.HOURLY_RATE;
    }

    @Override
    public BasePayResult calculate(BasePayInput input) {
        if (input.regularHours() == null) {
            throw new InvalidBasePayException("regularHours is required for HOURLY_RATE");
        }

        Money hourlyRate = input.rateAmount();
        Money basePay = hourlyRate.multiply(input.regularHours());
        String description = "Hourly rate (" + hourlyRate + " x " + input.regularHours() + "h)";
        return new BasePayResult(basePay, hourlyRate, description);
    }
}
