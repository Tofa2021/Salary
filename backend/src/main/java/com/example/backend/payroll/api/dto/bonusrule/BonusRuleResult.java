package com.example.backend.payroll.api.dto.bonusrule;

import java.math.BigDecimal;
import java.time.LocalDate;

public record BonusRuleResult(
        Long id,
        String name,
        Long positionId,
        Long employeeId,
        String type,
        String periodicity,
        BigDecimal percentage,
        BigDecimal fixedAmount,
        BigDecimal ratePerUnit,
        LocalDate from,
        LocalDate to
) {
}
