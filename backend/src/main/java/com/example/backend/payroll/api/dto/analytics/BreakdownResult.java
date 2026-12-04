package com.example.backend.payroll.api.dto.analytics;

import java.math.BigDecimal;

public record BreakdownResult(
        Long id,
        String name,
        BigDecimal gross,
        BigDecimal net,
        BigDecimal withholdings,
        long headcount,
        BigDecimal averageNetSalary
) {
}
