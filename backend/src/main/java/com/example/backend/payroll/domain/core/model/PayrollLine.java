package com.example.backend.payroll.domain.core.model;

import com.example.backend.payroll.domain.core.exception.InvalidPayrollException;
import com.example.backend.payroll.domain.shared.model.Money;

public record PayrollLine(
        PayrollLineType type,
        String code,
        String description,
        Money amount
) {
    public PayrollLine {
        if (type == null) {
            throw new InvalidPayrollException("line type is required");
        }
        if (code == null || code.isBlank()) {
            throw new InvalidPayrollException("line code is required");
        }
        if (description == null || description.isBlank()) {
            throw new InvalidPayrollException("line description is required");
        }
        if (amount == null) {
            throw new InvalidPayrollException("line amount is required");
        }
    }
}
