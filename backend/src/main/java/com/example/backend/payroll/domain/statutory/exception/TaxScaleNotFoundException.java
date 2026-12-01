package com.example.backend.payroll.domain.statutory.exception;

import com.example.backend.shared.exception.NotFoundException;

import java.time.LocalDate;
import java.util.Map;

public class TaxScaleNotFoundException extends NotFoundException {
    public TaxScaleNotFoundException(String code, LocalDate date) {
        super("TaxScale", Map.of("code", code, "date", date.toString()));
    }

    public TaxScaleNotFoundException(Long id) {
        super("TaxScale", "id", String.valueOf(id));
    }
}
