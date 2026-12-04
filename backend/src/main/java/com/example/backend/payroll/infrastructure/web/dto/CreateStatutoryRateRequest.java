package com.example.backend.payroll.infrastructure.web.dto;

import java.time.LocalDate;

public record CreateStatutoryRateRequest(
        String code,
        double rate,
        MoneyRequest threshold,
        LocalDate validPeriodStart,
        LocalDate validPeriodEnd
) {
}
