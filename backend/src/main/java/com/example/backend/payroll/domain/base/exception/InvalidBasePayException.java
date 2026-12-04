package com.example.backend.payroll.domain.base.exception;

import com.example.backend.shared.exception.InvalidStateException;

public class InvalidBasePayException extends InvalidStateException {
    public InvalidBasePayException(String message) {
        super(message);
    }
}
