package com.example.backend.employee.api.dto;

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
        BigDecimal baseSalary,
        BigDecimal hourlyRate,
        int workHoursPerWeek,
        boolean mainJob
) {
}
