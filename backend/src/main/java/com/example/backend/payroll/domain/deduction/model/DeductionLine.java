package com.example.backend.payroll.domain.deduction.model;

import com.example.backend.payroll.domain.shared.model.Money;

public record DeductionLine(
        DeductionType type,
        String code,
        String description,
        Money amount
) {
    public DeductionLine {
        if (type == null) {
            throw new IllegalArgumentException("type is required");
        }
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("code is required");
        }
        if (amount == null) {
            throw new IllegalArgumentException("amount is required");
        }
        if (amount.isNegative()) {
            throw new IllegalArgumentException("amount must not be negative");
        }
    }
}
