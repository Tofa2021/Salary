package com.example.backend.payroll.infrastructure.web.dto;

import java.time.LocalDate;

public record CreateContributionRequest(
        String code,
        double rate,
        LocalDate validFrom,
        LocalDate validTo
) {
}
