package com.example.backend.payroll.domain.deduction.model;

import com.example.backend.payroll.domain.shared.model.Money;

import java.util.List;

public record DeductionSummary(
        List<DeductionLine> lines,
        Money total
) {
    public DeductionSummary {
        lines = lines == null ? List.of() : List.copyOf(lines);
        if (total == null) {
            throw new IllegalArgumentException("total is required");
        }
        if (total.isNegative()) {
            throw new IllegalArgumentException("total must not be negative");
        }
    }

    public static DeductionSummary empty(java.util.Currency currency) {
        return new DeductionSummary(List.of(), Money.zero(currency));
    }
}
