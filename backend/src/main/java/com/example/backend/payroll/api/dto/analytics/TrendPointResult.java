package com.example.backend.payroll.api.dto.analytics;

import java.math.BigDecimal;

public record TrendPointResult(
        int year,
        int month,
        BigDecimal gross,
        BigDecimal net,
        BigDecimal withholdings,
        BigDecimal employerCost,
        long headcount
) {
}
