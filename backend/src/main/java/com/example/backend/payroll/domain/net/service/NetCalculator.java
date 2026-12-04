package com.example.backend.payroll.domain.net.service;

import com.example.backend.payroll.domain.deduction.model.DeductionLine;
import com.example.backend.payroll.domain.deduction.model.DeductionSummary;
import com.example.backend.payroll.domain.net.exception.InvalidNetException;
import com.example.backend.payroll.domain.net.model.NetResult;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;

import java.util.Currency;
import java.util.List;

public class NetCalculator {
    private static final Percentage MAX_DEDUCTION_RATE = Percentage.of(50);

    public NetResult calculate(Money gross, Money tax, Money socialEmployee, DeductionSummary deductions) {
        if (gross == null) {
            throw new InvalidNetException("gross is required");
        }
        if (tax == null) {
            throw new InvalidNetException("tax is required");
        }
        if (socialEmployee == null) {
            throw new InvalidNetException("socialEmployee is required");
        }

        Currency currency = gross.currency();
        validateCurrency(currency, tax, socialEmployee);

        Money deductionsTotal = Money.zero(currency);
        if (deductions != null) {
            validateCurrency(currency, deductions.total());
            if (deductions.total().isNegative()) {
                throw new InvalidNetException("deductions total must not be negative");
            }
            for (DeductionLine line : deductions.lines()) {
                if (line == null) {
                    continue;
                }
                validateCurrency(currency, line.amount());
            }
            deductionsTotal = deductions.total();
        }

        Money statutoryWithholding = tax.add(socialEmployee);
        if (statutoryWithholding.isGreaterThan(gross)) {
            throw new InvalidNetException("statutory withholding cannot exceed gross");
        }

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

    public NetResult calculate(Money gross, Money tax, Money socialEmployee, List<DeductionLine> lines) {
        if (gross == null) {
            throw new InvalidNetException("gross is required");
        }
        Currency currency = gross.currency();
        Money total = Money.zero(currency);
        if (lines != null) {
            for (DeductionLine line : lines) {
                if (line == null) {
                    continue;
                }
                validateCurrency(currency, line.amount());
                total = total.add(line.amount());
            }
        }
        return calculate(gross, tax, socialEmployee, new DeductionSummary(lines, total));
    }

    private void validateCurrency(Currency expected, Money... amounts) {
        for (Money amount : amounts) {
            if (amount != null && !amount.currency().equals(expected)) {
                throw new InvalidNetException("currency must match gross currency");
            }
        }
    }
}
