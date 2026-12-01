package com.example.backend.payroll.domain.base.model;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;
import java.util.Currency;

public record BasePayInput(
        Long contractId,
        DateRange period,
        Currency currency,
        PaymentSystem paymentSystem,
        Money rateAmount,
        BigDecimal positionTariffCoefficient,
        BigDecimal regularHours,
        BigDecimal normHours,
        WorkVolumeSummary workVolume,
        SalesSummary salesSummary
) {
    public BasePayInput {
        if (contractId == null) {
            throw new InvalidBasePayException("contractId is required");
        }
        if (period == null) {
            throw new InvalidBasePayException("period is required");
        }
        if (currency == null) {
            throw new InvalidBasePayException("currency is required");
        }
        if (paymentSystem == null) {
            throw new InvalidBasePayException("paymentSystem is required");
        }
        if (rateAmount == null) {
            throw new InvalidBasePayException("rateAmount is required");
        }
        if (!rateAmount.currency().equals(currency)) {
            throw new InvalidBasePayException("rateAmount currency must match payslip currency");
        }
        if (positionTariffCoefficient != null && positionTariffCoefficient.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidBasePayException("positionTariffCoefficient must be > 0");
        }
        if (regularHours != null && regularHours.compareTo(BigDecimal.ZERO) < 0) {
            throw new InvalidBasePayException("regularHours must be >= 0");
        }
        if (normHours != null && normHours.compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidBasePayException("normHours must be > 0");
        }
        if (salesSummary != null && !salesSummary.salesAmount().currency().equals(currency)) {
            throw new InvalidBasePayException("salesAmount currency must match payslip currency");
        }
    }

    public BigDecimal effectiveTariffCoefficient() {
        return positionTariffCoefficient != null ? positionTariffCoefficient : BigDecimal.ONE;
    }
}