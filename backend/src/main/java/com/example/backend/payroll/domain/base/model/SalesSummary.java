package com.example.backend.payroll.domain.base.model;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;

public record SalesSummary(
        Long contractId,
        DateRange period,
        Money salesAmount
) {
    public SalesSummary {
        if (contractId == null) {
            throw new InvalidBasePayException("contractId is required");
        }
        if (period == null) {
            throw new InvalidBasePayException("period is required");
        }
        if (salesAmount == null || salesAmount.isNegative()) {
            throw new InvalidBasePayException("valid non-negative salesAmount is required");
        }
    }
}
