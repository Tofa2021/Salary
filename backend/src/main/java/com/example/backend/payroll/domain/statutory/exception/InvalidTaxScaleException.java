package com.example.backend.payroll.domain.statutory.exception;

import com.example.backend.shared.exception.InvalidStateException;

public class InvalidTaxScaleException extends InvalidStateException {
    public InvalidTaxScaleException(String message) {
        super(message);
    }
}
