package com.example.backend.payroll.api.dto.statutory;

import com.example.backend.payroll.domain.shared.model.DateRange;

import java.util.List;

public record CreateTaxScaleCommand(
        String code,
        String name,
        List<TaxBracketDto> brackets,
        DateRange validPeriod
) {
}
