package com.example.backend.payroll.api.dto.employer;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EmployerContributionResult(Long id, String code, BigDecimal rate, LocalDate from, LocalDate to) {
}
