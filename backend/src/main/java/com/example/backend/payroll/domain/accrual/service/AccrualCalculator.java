package com.example.backend.payroll.domain.accrual.service;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.accrual.model.AccrualLine;
import com.example.backend.payroll.domain.accrual.model.AccrualResult;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.policy.BonusPolicy;
import com.example.backend.payroll.domain.accrual.policy.HolidayPolicy;
import com.example.backend.payroll.domain.accrual.policy.NightShiftPolicy;
import com.example.backend.payroll.domain.accrual.policy.OvertimePolicy;
import com.example.backend.payroll.domain.base.model.SalesSummary;
import com.example.backend.payroll.domain.base.model.WorkVolumeSummary;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.HourType;
import com.example.backend.payroll.domain.shared.model.HoursSummary;
import com.example.backend.payroll.domain.shared.model.Money;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Currency;
import java.util.List;

@RequiredArgsConstructor
public class AccrualCalculator {
    private final OvertimePolicy overtimePolicy;
    private final NightShiftPolicy nightShiftPolicy;
    private final HolidayPolicy holidayPolicy;
    private final BonusPolicy bonusPolicy;

    public AccrualResult calculate(
            DateRange period,
            Currency currency,
            Money basePay,
            Money hourlyRate,
            HoursSummary hours,
            List<BonusRule> bonusRules,
            WorkVolumeSummary workVolume,
            SalesSummary salesSummary
    ) {
        if (currency == null) {
            throw new InvalidBonusRuleException("currency is required");
        }
        if (basePay == null || hourlyRate == null) {
            throw new InvalidBonusRuleException("basePay and hourlyRate are required");
        }
        if (!basePay.currency().equals(currency) || !hourlyRate.currency().equals(currency)) {
            throw new InvalidBonusRuleException("basePay and hourlyRate currency must match accrual currency");
        }

        HoursSummary effectiveHours = hours != null ? hours : HoursSummary.empty();
        List<AccrualLine> lines = new ArrayList<>();

        BigDecimal overtimeHours = effectiveHours.get(HourType.OVERTIME);
        if (overtimeHours.signum() > 0) {
            Money overtimeAmount = overtimePolicy.calculate(hourlyRate, overtimeHours);
            if (!overtimeAmount.isZero()) {
                lines.add(new AccrualLine("OVERTIME", "Overtime pay (" + overtimeHours + "h)", overtimeAmount));
            }
        }

        BigDecimal nightHours = effectiveHours.get(HourType.NIGHT);
        if (nightHours.signum() > 0) {
            Money nightAmount = nightShiftPolicy.calculate(hourlyRate, nightHours);
            if (!nightAmount.isZero()) {
                lines.add(new AccrualLine("NIGHT", "Night shift pay (" + nightHours + "h)", nightAmount));
            }
        }

        BigDecimal holidayHours = effectiveHours.get(HourType.HOLIDAY);
        if (holidayHours.signum() > 0) {
            Money holidayAmount = holidayPolicy.calculate(hourlyRate, holidayHours);
            if (!holidayAmount.isZero()) {
                lines.add(new AccrualLine("HOLIDAY", "Holiday pay (" + holidayHours + "h)", holidayAmount));
            }
        }

        List<AccrualLine> bonusLines = bonusPolicy.calculate(
                bonusRules,
                period,
                currency,
                basePay,
                workVolume,
                salesSummary
        );
        lines.addAll(bonusLines);

        Money total = Money.zero(currency);
        for (AccrualLine line : lines) {
            total = total.add(line.amount());
        }

        return AccrualResult.of(lines, total);
    }

    public Money calculateGross(Money basePay, AccrualResult accrualResult) {
        if (basePay == null || accrualResult == null) {
            throw new InvalidBonusRuleException("basePay and accrualResult are required");
        }
        return basePay.add(accrualResult.total());
    }
}
