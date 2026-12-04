package com.example.backend.payroll.domain.core.exception;

import com.example.backend.shared.exception.InvalidStateException;

public class InvalidPayrollException extends InvalidStateException {
    public InvalidPayrollException(String message) {
        super(message);
    }
}
