package com.example.backend.payroll.infrastructure.web.dto;

import java.time.LocalDate;

public record ChangeStatutoryRatePeriodRequest(
        LocalDate validPeriodStart,
        LocalDate validPeriodEnd
) {
}
