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
import com.example.backend.payroll.domain.shared.model.HoursSummary;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.SurchargeHourType;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Currency;
import java.util.List;
import java.util.function.BiFunction;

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

        addSurchargeLine(
                lines,
                effectiveHours,
                SurchargeHourType.OVERTIME_FIRST_TWO,
                hourlyRate,
                overtimePolicy::calculateFirstTwo
        );
        addSurchargeLine(
                lines,
                effectiveHours,
                SurchargeHourType.OVERTIME_SUBSEQUENT,
                hourlyRate,
                overtimePolicy::calculateSubsequent
        );
        addSurchargeLine(lines, effectiveHours, SurchargeHourType.NIGHT, hourlyRate, nightShiftPolicy::calculate);
        addSurchargeLine(lines, effectiveHours, SurchargeHourType.HOLIDAY, hourlyRate, holidayPolicy::calculate);

        List<AccrualLine> bonusLines = bonusPolicy.calculate(
                bonusRules,
                period,
                currency,
                basePay,
                workVolume,
                salesSummary
        );
        if (bonusLines != null && !bonusLines.isEmpty()) {
            lines.addAll(bonusLines);
        }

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
        if (!basePay.currency().equals(accrualResult.total().currency())) {
            throw new InvalidBonusRuleException("basePay and accrualResult currency must match");
        }
        return basePay.add(accrualResult.total());
    }

    private void addSurchargeLine(
            List<AccrualLine> lines,
            HoursSummary hours,
            SurchargeHourType type,
            Money hourlyRate,
            BiFunction<Money, BigDecimal, Money> policyCalculator
    ) {
        BigDecimal surchargeHours = hours.surcharge(type);
        if (surchargeHours == null || surchargeHours.signum() <= 0) {
            return;
        }
        Money amount = policyCalculator.apply(hourlyRate, surchargeHours);
        if (amount != null && !amount.isZero()) {
            lines.add(new AccrualLine(
                    type.name(),
                    type.name() + " surcharge (" + surchargeHours + "h)",
                    amount
            ));
        }
    }
}
