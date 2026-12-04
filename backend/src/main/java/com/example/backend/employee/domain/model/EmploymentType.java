package com.example.backend.employee.domain.model;

import com.example.backend.employee.domain.exception.employee.UnknownEmploymentTypeException;

public enum EmploymentType {
    FULL_TIME,
    PART_TIME,
    ;

    public static EmploymentType from(String value) {
        if (value == null || value.isBlank()) {
            throw new UnknownEmploymentTypeException(null);
        }

        try {
            return valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new UnknownEmploymentTypeException(value);
        }
    }
}
