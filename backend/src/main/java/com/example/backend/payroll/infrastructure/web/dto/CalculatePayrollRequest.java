package com.example.backend.payroll.infrastructure.web.dto;

import java.math.BigDecimal;

public record CalculatePayrollRequest(
        Long contractId,
        int month,
        int year,
        BigDecimal unitsProduced,
        BigDecimal salesAmount
) {
}
