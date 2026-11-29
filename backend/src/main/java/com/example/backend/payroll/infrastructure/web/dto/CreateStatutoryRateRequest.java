package com.example.backend.payroll.infrastructure.web.dto;

import com.example.backend.payroll.domain.shared.model.DateRange;

public record CreateStatutoryRateRequest(
        String code,
        double rate,
        String currency,
        Double threshold,
        DateRange validPeriod
) {
}
