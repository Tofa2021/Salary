package com.example.backend.payroll.api.dto.payroll;

import com.example.backend.payroll.domain.shared.model.Period;

public record CalculatePayrollCommand(Long contractId, Period period) {
}
