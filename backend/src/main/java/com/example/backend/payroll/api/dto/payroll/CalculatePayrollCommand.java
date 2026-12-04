package com.example.backend.payroll.api.dto.payroll;

import com.example.backend.payroll.domain.shared.model.Period;

import java.math.BigDecimal;

public record CalculatePayrollCommand(
        Long contractId,
        Period period,
        BigDecimal unitsProduced,
        BigDecimal salesAmount
) {
    public CalculatePayrollCommand(Long contractId, Period period) {
        this(contractId, period, null, null);
    }
}
