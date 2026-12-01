package com.example.backend.payroll.domain.base.model;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.shared.model.Money;

public record BasePayResult(
        Money basePay,
        Money hourlyRate,
        String description
) {
    public BasePayResult {
        if (basePay == null) {
            throw new InvalidBasePayException("basePay is required");
        }
        if (hourlyRate == null) {
            throw new InvalidBasePayException("hourlyRate is required");
        }
        if (!basePay.currency().equals(hourlyRate.currency())) {
            throw new InvalidBasePayException("basePay and hourlyRate must share currency");
        }
        if (description == null || description.isBlank()) {
            throw new InvalidBasePayException("description is required");
        }
    }
}
