package com.example.backend.employee.api.dto;

import com.example.backend.employee.domain.model.Gender;

import java.time.LocalDate;

public record UpdateEmployeeCommand(
        String surname,
        String name,
        String middleName,
        Gender gender,
        LocalDate birthDate,
        Boolean disabled,
        Integer childrenCount
) {
}
