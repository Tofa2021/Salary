package com.example.backend.payroll.domain.net.service;

import com.example.backend.payroll.domain.deduction.model.DeductionResult;
import com.example.backend.payroll.domain.net.exception.InvalidNetException;
import com.example.backend.payroll.domain.net.model.NetResult;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;

import java.math.BigDecimal;
import java.util.List;

public class NetCalculator {
    private static final Percentage MAX_DEDUCTION_RATE = Percentage.of(50);

    public NetResult calculate(Money gross, Money tax, Money socialEmployee, List<DeductionResult> deductions) {
        if (gross == null) {
            throw new InvalidNetException("gross is required");
        }
        if (tax == null) {
            throw new InvalidNetException("tax is required");
        }
        if (socialEmployee == null) {
            throw new InvalidNetException("socialEmployee is required");
        }
        if (deductions == null) {
            deductions = List.of();
        }

        Money deductionsTotal = Money.of(deductions.stream()
                .map(DeductionResult::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add), gross.currency());

        Money statutoryWithholding = tax.add(socialEmployee);
        Money netAfterTax = gross.subtract(statutoryWithholding);

        Money maxDeductions = netAfterTax.multiply(MAX_DEDUCTION_RATE);
        if (deductionsTotal.isGreaterThan(maxDeductions)) {
            throw new InvalidNetException("deductions exceed 50% of net after tax");
        }

        Money totalWithholding = statutoryWithholding.add(deductionsTotal);
        Money net = gross.subtract(totalWithholding);

        if (net.isNegative()) {
            throw new InvalidNetException("net cannot be negative");
        }
        if (net.isGreaterThan(gross)) {
            throw new InvalidNetException("net cannot exceed gross");
        }
        return new NetResult(totalWithholding, net);
    }
}
