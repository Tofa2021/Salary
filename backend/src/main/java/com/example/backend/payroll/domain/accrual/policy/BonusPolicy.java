package com.example.backend.payroll.domain.accrual.policy;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.accrual.model.AccrualLine;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.model.BonusType;
import com.example.backend.payroll.domain.base.model.SalesSummary;
import com.example.backend.payroll.domain.base.model.WorkVolumeSummary;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Currency;
import java.util.List;
import java.util.Optional;

public class BonusPolicy {
    public List<AccrualLine> calculate(
            List<BonusRule> rules,
            DateRange period,
            Currency currency,
            Money basePay,
            WorkVolumeSummary workVolume,
            SalesSummary salesSummary
    ) {
        if (currency == null) {
            throw new InvalidBonusRuleException("currency is required");
        }
        if (basePay == null) {
            throw new InvalidBonusRuleException("basePay is required");
        }
        if (!basePay.currency().equals(currency)) {
            throw new InvalidBonusRuleException("basePay currency must match accrual currency");
        }
        if (rules == null || rules.isEmpty()) {
            return List.of();
        }

        List<AccrualLine> lines = new ArrayList<>();
        List<BonusRule> grossPercentRules = new ArrayList<>();
        Money runningGross = basePay;

        for (BonusRule rule : rules) {
            if (rule == null) {
                continue;
            }
            if (!rule.appliesToPeriod(period)) {
                continue;
            }
            if (rule.getType() == BonusType.PERCENT_GROSS) {
                grossPercentRules.add(rule);
                continue;
            }

            calculateSingle(rule, currency, basePay, runningGross, workVolume, salesSummary)
                    .ifPresent(line -> {
                        lines.add(line);
                    });
        }

        for (AccrualLine line : lines) {
            runningGross = runningGross.add(line.amount());
        }

        for (BonusRule rule : grossPercentRules) {
            calculateSingle(rule, currency, basePay, runningGross, workVolume, salesSummary)
                    .ifPresent(line -> {
                        lines.add(line);
                    });
        }

        return List.copyOf(lines);
    }

    public Optional<AccrualLine> calculateSingle(
            BonusRule rule,
            Currency currency,
            Money basePay,
            Money currentGross,
            WorkVolumeSummary workVolume,
            SalesSummary salesSummary
    ) {
        if (rule == null) {
            throw new InvalidBonusRuleException("rule is required");
        }
        if (currency == null) {
            throw new InvalidBonusRuleException("currency is required");
        }

        Money amount = switch (rule.getType()) {
            case FIXED -> calculateFixed(rule, currency);
            case PERCENT_BASE -> calculatePercentage(rule, basePay, currency, "basePay");
            case PERCENT_GROSS -> calculatePercentage(rule, currentGross, currency, "currentGross");
            case PER_UNIT -> calculatePerUnit(rule, workVolume, currency);
            case PERCENT_SALES -> calculatePercentSales(rule, salesSummary, currency);
        };

        if (amount.isZero()) {
            return Optional.empty();
        }

        String description = "Bonus: " + rule.getName() + " (" + rule.getType().name() + ")";
        return Optional.of(new AccrualLine("BONUS_" + rule.getType().name(), description, amount));
    }

    private Money calculateFixed(BonusRule rule, Currency currency) {
        Money fixed = rule.getFixedAmount();
        if (fixed == null) {
            throw new InvalidBonusRuleException("fixedAmount is required for FIXED bonus");
        }
        if (!fixed.currency().equals(currency)) {
            throw new InvalidBonusRuleException("fixedAmount currency must match accrual currency");
        }
        return fixed;
    }

    private Money calculatePercentage(BonusRule rule, Money target, Currency currency, String label) {
        if (target == null) {
            throw new InvalidBonusRuleException(label + " is required for percentage bonus");
        }
        if (!target.currency().equals(currency)) {
            throw new InvalidBonusRuleException(label + " currency must match accrual currency");
        }
        Percentage percentage = rule.getPercentage();
        if (percentage == null) {
            throw new InvalidBonusRuleException("percentage is required for percentage bonus");
        }
        return target.multiply(percentage);
    }

    private Money calculatePerUnit(BonusRule rule, WorkVolumeSummary workVolume, Currency currency) {
        if (workVolume == null) {
            return Money.zero(currency);
        }
        BigDecimal ratePerUnit = rule.getRatePerUnit();
        if (ratePerUnit == null || ratePerUnit.signum() <= 0) {
            throw new InvalidBonusRuleException("ratePerUnit must be > 0 for PER_UNIT bonus");
        }
        return Money.of(ratePerUnit.multiply(workVolume.units()), currency);
    }

    private Money calculatePercentSales(BonusRule rule, SalesSummary salesSummary, Currency currency) {
        if (salesSummary == null) {
            return Money.zero(currency);
        }
        Money salesAmount = salesSummary.salesAmount();
        if (!salesAmount.currency().equals(currency)) {
            throw new InvalidBonusRuleException("salesAmount currency must match accrual currency");
        }
        Percentage pct = rule.getPercentage() != null
                ? rule.getPercentage()
                : Percentage.of(rule.getRatePerUnit());
        return salesAmount.multiply(pct);
    }
}
