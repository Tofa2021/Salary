package com.example.backend.payroll.infrastructure.web.dto;

import java.math.BigDecimal;

public record MoneyRequest(BigDecimal amount, String currency) {
}
