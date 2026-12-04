package com.example.backend.payroll.domain.core.service;

import com.example.backend.payroll.domain.accrual.model.AccrualLine;
import com.example.backend.payroll.domain.accrual.model.AccrualResult;
import com.example.backend.payroll.domain.accrual.service.AccrualCalculator;
import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.payroll.domain.base.policy.BasePayResolver;
import com.example.backend.payroll.domain.core.exception.InvalidPayrollException;
import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollInput;
import com.example.backend.payroll.domain.core.model.PayrollLine;
import com.example.backend.payroll.domain.core.model.PayrollLineType;
import com.example.backend.payroll.domain.deduction.model.DeductionSummary;
import com.example.backend.payroll.domain.deduction.service.DeductionCalculator;
import com.example.backend.payroll.domain.employer.model.EmployerResult;
import com.example.backend.payroll.domain.employer.service.EmployerCalculator;
import com.example.backend.payroll.domain.net.model.NetResult;
import com.example.backend.payroll.domain.net.service.NetCalculator;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.statutory.model.StatutoryLine;
import com.example.backend.payroll.domain.statutory.model.StatutoryResult;
import com.example.backend.payroll.domain.statutory.model.TaxReliefInput;
import com.example.backend.payroll.domain.statutory.service.StatutoryCalculator;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@RequiredArgsConstructor
public class PayrollCalculator {
    private final BasePayResolver basePayResolver;
    private final AccrualCalculator accrualCalculator;
    private final StatutoryCalculator statutoryCalculator;
    private final DeductionCalculator deductionCalculator;
    private final NetCalculator netCalculator;
    private final EmployerCalculator employerCalculator;

    public Payroll calculate(PayrollInput input) {
        if (input == null) {
            throw new InvalidPayrollException("input is required");
        }
        if (input.contractId() == null) {
            throw new InvalidPayrollException("contractId is required");
        }
        if (input.currency() == null) {
            throw new InvalidPayrollException("currency is required");
        }
        if (input.period() == null) {
            throw new InvalidPayrollException("period is required");
        }

        DateRange periodRange = new DateRange(input.period().start(), input.period().end());
        Payroll payroll = Payroll.createDraft(
                input.contractId(),
                input.employeeId(),
                periodRange,
                input.currency()
        );

        BasePayResult basePayResult = resolveBase(input, periodRange);
        Money base = basePayResult.basePay();

        AccrualResult accrual = accrualCalculator.calculate(
                periodRange,
                input.currency(),
                base,
                basePayResult.hourlyRate(),
                input.hours(),
                input.bonusRules(),
                input.volume(),
                input.sales()
        );

        Money gross = accrualCalculator.calculateGross(base, accrual);

        TaxReliefInput reliefInput = buildTaxReliefInput(input);
        StatutoryResult statutory = statutoryCalculator.calculate(
                gross, input.incomeTaxRate(), input.socialRate(), reliefInput);

        DeductionSummary deductions = deductionCalculator.calculate(
                gross, statutory.tax(), input.deductions(), input.period().end());

        NetResult netResult = netCalculator.calculate(gross, statutory.tax(), statutory.socialEmployee(), deductions);

        EmployerResult employer = employerCalculator.calculate(
                gross, input.employerContributions(), input.period().end());

        List<PayrollLine> lines = new ArrayList<>();
        if (!base.isZero()) {
            lines.add(new PayrollLine(PayrollLineType.BASE, "BASE", "Базовая оплата", base));
        }
        for (AccrualLine line : accrual.lines()) {
            lines.add(new PayrollLine(mapAccrualType(line), line.code(), line.description(), line.amount()));
        }
        for (StatutoryLine line : statutory.lines()) {
            lines.add(new PayrollLine(PayrollLineType.STATUTORY_WITHHOLDING, line.code(), line.description(), line.amount()));
        }
        if (deductions != null && deductions.lines() != null) {
            deductions.lines().forEach(d ->
                    lines.add(new PayrollLine(PayrollLineType.DEDUCTION, d.code(), d.description(), d.amount()))
            );
        }
        if (employer != null && employer.lines() != null) {
            employer.lines().forEach(e ->
                    lines.add(new PayrollLine(PayrollLineType.EMPLOYER_CONTRIBUTION, e.code(), e.description(), e.amount()))
            );
        }

        LocalDateTime calculatedAt = input.clock() != null
                ? LocalDateTime.now(input.clock())
                : LocalDateTime.now();
        payroll.replaceLines(lines, calculatedAt);
        return payroll;
    }

    private BasePayResult resolveBase(PayrollInput input, DateRange periodRange) {
        BigDecimal regularHours = input.hours() != null
                ? input.hours().totalWorkedHours()
                : null;

        BasePayInput basePayInput = new BasePayInput(
                input.contractId(),
                periodRange,
                input.currency(),
                input.paymentSystem(),
                input.rateAmount(),
                input.positionTariffCoefficient(),
                regularHours,
                input.normHours(),
                input.volume(),
                input.sales()
        );
        return basePayResolver.resolve(basePayInput);
    }

    private PayrollLineType mapAccrualType(AccrualLine line) {
        if (line == null || line.code() == null) {
            return PayrollLineType.BONUS;
        }
        return switch (line.code().toUpperCase(Locale.ROOT)) {
            case "OVERTIME", "OVERTIME_FIRST_TWO", "OVERTIME_SUBSEQUENT" -> PayrollLineType.OVERTIME;
            case "NIGHT" -> PayrollLineType.NIGHT;
            case "HOLIDAY" -> PayrollLineType.HOLIDAY;
            default -> PayrollLineType.BONUS;
        };
    }

    private TaxReliefInput buildTaxReliefInput(PayrollInput input) {
        return input.taxRelief() != null
                ? input.taxRelief()
                : TaxReliefInput.none(input.currency());
    }
}
