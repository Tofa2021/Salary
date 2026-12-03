package com.example.backend.payroll.infrastructure.web.dto;

import java.time.LocalDate;

public record CreateStatutoryRateRequest(
        String code,
        double rate,
        LocalDate validPeriodStart,
        LocalDate validPeriodEnd
) {
}
