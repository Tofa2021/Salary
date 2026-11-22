package com.example.backend.payroll.api.dto.payroll;

import com.example.backend.payroll.domain.deduction.model.DeductionResult;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PayrollResult(
        Long id,
        Long employeeId,
        int year,
        int month,
        String status,
        BigDecimal base,
        BigDecimal gross,
        BigDecimal tax,
        BigDecimal socialEmployee,
        List<DeductionResult> deductions,
        BigDecimal net,
        BigDecimal employerContributions,
        BigDecimal employerCost,
        LocalDateTime calculatedAt,
        LocalDateTime approvedAt,
        Long approvedBy
) {
}
