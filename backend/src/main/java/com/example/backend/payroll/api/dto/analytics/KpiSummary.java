package com.example.backend.payroll.api.dto.analytics;

import java.math.BigDecimal;

public record KpiSummary(
        BigDecimal totalGross,
        BigDecimal totalNet,
        BigDecimal totalWithholdings,
        BigDecimal totalEmployerCost,
        long headcount,
        BigDecimal averageNetSalary,
        BigDecimal grossChangePct,
        BigDecimal netChangePct
) {
}
