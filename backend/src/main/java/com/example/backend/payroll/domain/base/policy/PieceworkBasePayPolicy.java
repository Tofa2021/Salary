package com.example.backend.payroll.domain.base.policy;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;

public class PieceworkBasePayPolicy implements BasePayPolicy {
    @Override
    public PaymentSystem supportedSystem() {
        return PaymentSystem.PIECEWORK;
    }

    @Override
    public BasePayResult calculate(BasePayInput input) {
        if (input.workVolume() == null) {
            throw new InvalidBasePayException("workVolume is required for PIECEWORK");
        }
        if (!input.workVolume().contractId().equals(input.contractId())) {
            throw new InvalidBasePayException("workVolume contractId mismatch");
        }

        Money basePay = input.rateAmount().multiply(input.workVolume().units());
        Money hourlyRate = (input.regularHours() != null && input.regularHours().compareTo(BigDecimal.ZERO) > 0)
                ? basePay.divide(input.regularHours())
                : Money.zero(input.currency());
        String description = "Piecework (" + input.workVolume().units() + " units)";
        return new BasePayResult(basePay, hourlyRate, description);
    }
}
