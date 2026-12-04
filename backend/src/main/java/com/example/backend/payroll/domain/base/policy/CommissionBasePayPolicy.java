package com.example.backend.payroll.domain.base.policy;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;

public class CommissionBasePayPolicy implements BasePayPolicy {
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final int SCALE = 4;

    @Override
    public PaymentSystem supportedSystem() {
        return PaymentSystem.COMMISSION;
    }

    @Override
    public BasePayResult calculate(BasePayInput input) {
        if (input.salesSummary() == null) {
            throw new InvalidBasePayException("salesSummary is required for COMMISSION");
        }
        if (!input.salesSummary().contractId().equals(input.contractId())) {
            throw new InvalidBasePayException("salesSummary contractId mismatch");
        }

        Percentage rate = Percentage.of(input.rateAmount().amount());
        Money basePay = input.salesSummary().salesAmount().multiply(rate);
        Money hourlyRate = (input.regularHours() != null && input.regularHours().compareTo(BigDecimal.ZERO) > 0)
                ? basePay.divide(input.regularHours())
                : Money.zero(input.currency());

        String description = "Commission (" + rate.value() + "% of " + input.salesSummary().salesAmount() + ")";
        return new BasePayResult(basePay, hourlyRate, description);
    }
}
