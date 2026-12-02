package com.example.backend.payroll.infrastructure.web.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateBonusRuleRequest(
        String name,
        String type,
        String periodicity,
        BigDecimal percentage,
        BigDecimal fixedAmount,
        BigDecimal ratePerUnit,
        Long contractId,
        Long positionId,
        LocalDate validPeriodStart,
        LocalDate validPeriodEnd
) {
}
