package com.example.backend.payroll.domain.accrual.policy;

import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.base.model.SalesSummary;
import com.example.backend.payroll.domain.base.model.WorkVolumeSummary;
import com.example.backend.payroll.domain.shared.model.Money;

import java.time.LocalDate;

public class BonusPolicy {
    public Money calculate(
            BonusRule rule,
            Money baseSalary,
            Money grossBeforeBonuses,
            WorkVolumeSummary volume,
            SalesSummary sales,
            LocalDate periodStart,
            LocalDate periodEnd
    ) {
        if (rule == null || !rule.isApplicableForPeriod(periodStart, periodEnd)) {
            return Money.zero(baseSalary.currency());
        }
        return switch (rule.getType()) {
            case PERCENT_SALARY -> baseSalary.multiply(rule.getPercentage());
            case PERCENT_GROSS -> grossBeforeBonuses.multiply(rule.getPercentage());
            case FIXED -> rule.getFixedAmount();
            case VOLUME -> {
                if (volume == null || volume.units().signum() <= 0) yield Money.zero(baseSalary.currency());
                yield Money.of(rule.getRatePerUnit().multiply(volume.units()), baseSalary.currency());
            }
            case SALES -> {
                if (sales == null || sales.amount().isNegative()) yield Money.zero(baseSalary.currency());
                yield Money.of(rule.getRatePerUnit().multiply(sales.amount().amount()), baseSalary.currency());
            }
        };
    }

}
