package com.example.backend.payroll.domain.accrual.model;

import java.time.LocalDate;

public enum BonusPeriodicity {
    MONTHLY,
    QUARTERLY,
    ANNUAL,
    ONE_TIME,
    ;

    private static int quarterOf(LocalDate date) {
        return (date.getMonthValue() - 1) / 3 + 1;
    }

    public boolean appliesTo(LocalDate periodStart, LocalDate periodEnd, LocalDate ruleStart) {
        if (ruleStart == null || periodStart == null || periodEnd == null) {
            return false;
        }
        return switch (this) {
            case MONTHLY -> true;
            case QUARTERLY -> quarterOf(periodEnd) == quarterOf(ruleStart)
                    && periodEnd.getYear() >= ruleStart.getYear();
            case ANNUAL -> periodEnd.getMonthValue() == ruleStart.getMonthValue()
                    && periodEnd.getYear() >= ruleStart.getYear();
            case ONE_TIME -> !ruleStart.isBefore(periodStart) && !ruleStart.isAfter(periodEnd);
        };
    }
}
