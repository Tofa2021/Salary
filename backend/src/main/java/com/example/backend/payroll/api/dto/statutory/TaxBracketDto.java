package com.example.backend.payroll.api.dto.statutory;

import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;

import java.math.BigDecimal;

public record TaxBracketDto(
        Money lowerBound,
        Money upperBound,
        Percentage rate
) {
    public record View(
            BigDecimal lowerBound,
            BigDecimal upperBound,
            BigDecimal rate,
            String currency
    ) {
    }
}
