package com.example.backend.payroll.api.dto.statutory;

import java.time.LocalDate;
import java.util.List;

public record TaxScaleResult(
        Long id,
        String code,
        String name,
        List<TaxBracketDto.View> brackets,
        LocalDate from,
        LocalDate to
) {
}
