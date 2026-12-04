package com.example.backend.employee.api.dto;

import com.example.backend.employee.domain.model.ContractType;
import com.example.backend.employee.domain.model.EmploymentType;
import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;
import java.time.LocalDate;

public record EmploymentContractResult(
        Long id,
        Long employeeId,
        Long departmentId,
        Long positionId,
        String contractNumber,
        LocalDate startDate,
        LocalDate endDate,
        LocalDate terminationDate,
        ContractType contractType,
        EmploymentType employmentType,
        PaymentSystem paymentSystem,
        BigDecimal rateAmount,
        int workHoursPerWeek,
        boolean mainJob,
        boolean active
) {
}
