package com.example.backend.payroll.api.dto.statutory;

import java.math.BigDecimal;
import java.time.LocalDate;

public record StatutoryRateResult(
        Long id,
        String code,
        BigDecimal rate,
        BigDecimal threshold,
        LocalDate from,
        LocalDate to
) {
}
