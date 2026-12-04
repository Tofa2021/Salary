package com.example.backend.payroll.domain.base.policy;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class MonthlySalaryBasePayPolicy implements BasePayPolicy {
    private static final int SCALE = 4;

    @Override
    public PaymentSystem supportedSystem() {
        return PaymentSystem.MONTHLY_SALARY;
    }

    @Override
    public BasePayResult calculate(BasePayInput input) {
        if (input.regularHours() == null || input.normHours() == null) {
            throw new InvalidBasePayException("regularHours and normHours are required for MONTHLY_SALARY");
        }

        if (input.normHours().signum() <= 0) {
            throw new InvalidBasePayException("normHours must be > 0 for " + PaymentSystem.MONTHLY_SALARY);
        }

        BigDecimal ratio = input.regularHours().divide(input.normHours(), SCALE, RoundingMode.HALF_UP);
        if (ratio.compareTo(BigDecimal.ONE) > 0) {
            ratio = BigDecimal.ONE;
        }

        Money basePay = input.rateAmount().multiply(ratio);
        Money hourlyRate = input.rateAmount().divide(input.normHours());
        String description = "Monthly salary (" + input.regularHours() + "/" + input.normHours() + "h)";
        return new BasePayResult(basePay, hourlyRate, description);
    }
}
