package com.example.backend.payroll.api.dto.rate;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TariffRateResult(
        Long id,
        Long positionId,
        BigDecimal amount,
        String type,
        LocalDate from,
        LocalDate to
) {
}
