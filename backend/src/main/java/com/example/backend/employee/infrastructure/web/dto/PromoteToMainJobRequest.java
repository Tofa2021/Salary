package com.example.backend.employee.infrastructure.web.dto;

import java.time.LocalDate;

public record PromoteToMainJobRequest(LocalDate effectiveDate) {
}
