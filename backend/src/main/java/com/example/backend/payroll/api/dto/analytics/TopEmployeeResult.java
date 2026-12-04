package com.example.backend.payroll.api.dto.analytics;

import java.math.BigDecimal;

public record TopEmployeeResult(
        Long employeeId,
        String fullName,
        String personnelNumber,
        String departmentName,
        BigDecimal gross,
        BigDecimal net
) {
}
