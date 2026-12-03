package com.example.backend.payroll.infrastructure.web.dto;

public record CalculatePayrollRequest(Long contractId, int month, int year) {
}
