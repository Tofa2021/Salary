package com.example.backend.employee.api.dto;

import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CreateEmploymentContractCommand(
        Long employeeId,
        Long departmentId,
        Long positionId,
        String contractNumber,
        LocalDate startDate,
        LocalDate endDate,
        String contractType,
        String employmentType,
        PaymentSystem paymentSystem,
        BigDecimal rateAmount,
        int workHoursPerWeek,
        boolean mainJob
) {
}
