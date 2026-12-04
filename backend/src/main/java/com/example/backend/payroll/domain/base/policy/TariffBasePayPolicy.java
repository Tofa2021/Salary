package com.example.backend.payroll.domain.base.policy;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;
import java.math.RoundingMode;

public class TariffBasePayPolicy implements BasePayPolicy {
    private static final int SCALE = 4;

    @Override
    public PaymentSystem supportedSystem() {
        return PaymentSystem.TARIFF;
    }

    @Override
    public BasePayResult calculate(BasePayInput input) {
        if (input.regularHours() == null || input.normHours() == null) {
            throw new InvalidBasePayException("regularHours and normHours are required for TARIFF");
        }

        if (input.normHours().signum() <= 0) {
            throw new InvalidBasePayException("normHours must be > 0 for " + PaymentSystem.TARIFF);
        }

        BigDecimal coefficient = input.effectiveTariffCoefficient();
        Money fullTariffPay = input.rateAmount().multiply(coefficient);

        BigDecimal ratio = input.regularHours().divide(input.normHours(), SCALE, RoundingMode.HALF_UP);
        if (ratio.compareTo(BigDecimal.ONE) > 0) {
            ratio = BigDecimal.ONE;
        }

        Money basePay = fullTariffPay.multiply(ratio);
        Money hourlyRate = fullTariffPay.divide(input.normHours());
        String description = "Tariff pay (coeff " + coefficient + ", " + input.regularHours() + "/" + input.normHours() + "h)";
        return new BasePayResult(basePay, hourlyRate, description);
    }
}
