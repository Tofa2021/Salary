package com.example.backend.payroll.domain.deduction.policy;

import com.example.backend.payroll.domain.deduction.exception.InvalidDeductionException;
import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.deduction.model.DeductionBase;
import com.example.backend.payroll.domain.deduction.model.DeductionLine;
import com.example.backend.payroll.domain.deduction.model.DeductionSummary;
import com.example.backend.payroll.domain.shared.model.Money;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Currency;
import java.util.List;

public class DeductionPolicy {
    public DeductionSummary calculate(Money gross, Money tax, List<Deduction> deductions, LocalDate calculationDate) {
        if (gross == null) {
            throw new InvalidDeductionException("gross is required");
        }
        if (calculationDate == null) {
            throw new InvalidDeductionException("calculationDate is required");
        }

        Currency currency = gross.currency();
        Money effectiveTax = tax != null ? tax : Money.zero(currency);
        if (!effectiveTax.currency().equals(currency)) {
            throw new InvalidDeductionException("tax currency must match gross currency");
        }

        Money grossMinusTax = gross.subtract(effectiveTax);
        if (grossMinusTax.isNegative()) {
            grossMinusTax = Money.zero(currency);
        }

        if (deductions == null || deductions.isEmpty()) {
            return DeductionSummary.empty(currency);
        }

        List<DeductionLine> lines = new ArrayList<>();
        Money total = Money.zero(currency);

        for (Deduction deduction : deductions) {
            if (deduction == null || !deduction.appliesTo(calculationDate)) {
                continue;
            }

            Money amount = calculateSingleAmount(deduction, gross, grossMinusTax, currency);
            if (amount.isZero()) {
                continue;
            }

            String description = (deduction.getDescription() != null && !deduction.getDescription().isBlank())
                    ? deduction.getDescription()
                    : deduction.getType().name();

            lines.add(new DeductionLine(
                    deduction.getType(),
                    deduction.getType().name(),
                    description,
                    amount
            ));
            total = total.add(amount);
        }

        return new DeductionSummary(lines, total);
    }

    private Money calculateSingleAmount(
            Deduction deduction,
            Money gross,
            Money grossMinusTax,
            Currency currency
    ) {
        if (deduction.getFixedAmount() != null) {
            Money fixed = deduction.getFixedAmount();
            if (!fixed.currency().equals(currency)) {
                throw new InvalidDeductionException("deduction currency must match gross currency");
            }
            return fixed;
        }

        Money targetBase = deduction.getBase() == DeductionBase.GROSS_MINUS_TAX
                ? grossMinusTax
                : gross;
        return targetBase.multiply(deduction.getPercentage());
    }
}
