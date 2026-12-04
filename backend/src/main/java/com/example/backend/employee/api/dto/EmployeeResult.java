package com.example.backend.employee.api.dto;

import java.time.LocalDate;

public record EmployeeResult(
        Long id,
        String personnelNumber,
        String surname,
        String name,
        String middleName,
        LocalDate hireDate,
        LocalDate dismissalDate,
        int dependentChildrenCount
) {
}
