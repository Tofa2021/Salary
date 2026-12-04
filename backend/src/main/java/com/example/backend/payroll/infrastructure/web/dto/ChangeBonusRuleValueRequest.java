package com.example.backend.payroll.infrastructure.web.dto;

import java.math.BigDecimal;

public record ChangeBonusRuleValueRequest(
        String type,
        BigDecimal percentage,
        MoneyRequest fixedAmount,
        BigDecimal ratePerUnit
) {
}
