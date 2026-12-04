package com.example.backend.payroll.api.dto.deduction;

import com.example.backend.payroll.domain.deduction.model.DeductionBase;
import com.example.backend.payroll.domain.deduction.model.DeductionType;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;

public record CreateDeductionCommand(
        Long contractId,
        DeductionType type,
        String description,
        Percentage percentage,
        Money fixedAmount,
        DeductionBase deductionBase,
        DateRange validPeriod
) {
}
