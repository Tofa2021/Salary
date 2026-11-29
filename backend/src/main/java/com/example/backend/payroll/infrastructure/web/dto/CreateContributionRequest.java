package com.example.backend.payroll.infrastructure.web.dto;

import com.example.backend.payroll.domain.shared.model.DateRange;

public record CreateContributionRequest(String code, double rate, DateRange validPeriod) {
}
