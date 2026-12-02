package com.example.backend.payroll.infrastructure.web.dto;

import java.math.BigDecimal;

public record ChangeDeductionValueRequest(
        String type,
        String description,
        BigDecimal percentage,
        BigDecimal fixedAmount,
        String deductionBase
) {
}
