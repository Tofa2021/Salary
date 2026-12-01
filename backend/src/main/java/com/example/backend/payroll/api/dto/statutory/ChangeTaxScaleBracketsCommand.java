package com.example.backend.payroll.api.dto.statutory;

import java.util.List;

public record ChangeTaxScaleBracketsCommand(
        String name,
        List<TaxBracketDto> brackets
) {
}
