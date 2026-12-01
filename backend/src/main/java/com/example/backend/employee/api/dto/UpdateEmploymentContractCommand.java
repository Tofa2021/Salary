package com.example.backend.employee.api.dto;

import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;

public record UpdateEmploymentContractCommand(
        PaymentSystem paymentSystem,
        BigDecimal rateAmount,
        Integer workHoursPerWeek,
        String employmentType
) {
}
