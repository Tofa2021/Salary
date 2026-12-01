package com.example.backend.position.exception;

import com.example.backend.shared.exception.InvalidStateException;

public class PositionHasContractsException extends InvalidStateException {
    public PositionHasContractsException(Long id) {
        super("Position with id = " + id + " has employment contacts");
    }
}
