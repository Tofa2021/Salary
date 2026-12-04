package com.example.backend.payroll.domain.accrual.model;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.shared.model.Money;

import java.util.List;

public record AccrualResult(
        List<AccrualLine> lines,
        Money total
) {
    public AccrualResult {
        lines = lines == null ? List.of() : List.copyOf(lines);
        if (total == null) {
            throw new InvalidBonusRuleException("total is required");
        }
    }

    public static AccrualResult of(List<AccrualLine> lines, Money total) {
        return new AccrualResult(lines, total);
    }
}
