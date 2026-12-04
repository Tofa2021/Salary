package com.example.backend.payroll.infrastructure.web.dto;

import java.time.LocalDate;

public record ChangeDeductionPeriodRequest(
        LocalDate validPeriodStart,
        LocalDate validPeriodEnd
) {
}
