package com.example.backend.payroll.domain.deduction.model;

import java.math.BigDecimal;

public record DeductionResult(
        String code,
        String description,
        BigDecimal amount
) {
    public DeductionResult {
        if (code == null || code.isBlank()) {
            throw new IllegalArgumentException("code is required");
        }
        if (amount == null) {
            throw new IllegalArgumentException("amount is required");
        }
    }
}
