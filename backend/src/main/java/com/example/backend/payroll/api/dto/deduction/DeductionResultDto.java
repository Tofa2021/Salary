package com.example.backend.payroll.api.dto.deduction;

import java.math.BigDecimal;
import java.time.LocalDate;

public record DeductionResultDto(
        Long id,
        Long employeeId,
        String type,
        String description,
        BigDecimal percentage,
        BigDecimal fixedAmount,
        String base,
        LocalDate from,
        LocalDate to
) {
}
