package com.example.backend.payroll.domain.core.model;

import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.base.model.SalesSummary;
import com.example.backend.payroll.domain.base.model.WorkVolumeSummary;
import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.employer.model.EmployerContribution;
import com.example.backend.payroll.domain.shared.model.HoursSummary;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Period;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.model.TaxReliefInput;
import com.example.backend.payroll.domain.statutory.model.TaxScale;
import com.example.backend.shared.model.PaymentSystem;

import java.math.BigDecimal;
import java.time.Clock;
import java.util.Currency;
import java.util.List;

public record PayrollInput(
        Long contractId,
        Long employeeId,
        Currency currency,
        PaymentSystem paymentSystem,
        Money rateAmount,
        BigDecimal positionTariffCoefficient,
        TaxScale incomeTaxScale,
        Period period,
        HoursSummary hours,
        BigDecimal normHours,
        WorkVolumeSummary volume,
        SalesSummary sales,
        List<BonusRule> bonusRules,
        StatutoryRate incomeTaxRate,
        StatutoryRate socialRate,
        TaxReliefInput taxRelief,
        List<Deduction> deductions,
        List<EmployerContribution> employerContributions,
        Clock clock
) {
}
