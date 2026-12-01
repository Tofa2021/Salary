package com.example.backend.payroll.domain.base.model;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.shared.model.DateRange;

import java.math.BigDecimal;

public record WorkVolumeSummary(
        Long contractId,
        DateRange period,
        BigDecimal units
) {
    public WorkVolumeSummary {
        if (contractId == null) {
            throw new InvalidBasePayException("contractId is required");
        }
        if (period == null) {
            throw new InvalidBasePayException("period is required");
        }
        if (units == null || units.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidBasePayException("units must be >= 0");
        }
    }
}
