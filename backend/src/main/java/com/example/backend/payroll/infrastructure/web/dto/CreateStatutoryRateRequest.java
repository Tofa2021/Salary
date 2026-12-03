package com.example.backend.payroll.infrastructure.web.dto;

import com.example.backend.payroll.domain.shared.model.DateRange;

import java.math.BigDecimal;

public record CreateStatutoryRateRequest(
        String code,
        double rate,
        String currency,
        BigDecimal threshold,
        DateRange validPeriod
) {
}
