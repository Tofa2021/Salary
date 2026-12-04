package com.example.backend.payroll.infrastructure.web.dto;

public record ChangeStatutoryRateRequest(
        double rate,
        MoneyRequest threshold
) {
}
