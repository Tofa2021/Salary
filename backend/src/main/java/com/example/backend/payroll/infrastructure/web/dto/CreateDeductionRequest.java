package com.example.backend.payroll.infrastructure.web.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateDeductionRequest(
        Long contractId,
        String type,
        String description,
        BigDecimal percentage,
        BigDecimal fixedAmount,
        String deductionBase,
        LocalDate validPeriodStart,
        LocalDate validPeriodEnd
) {
}
