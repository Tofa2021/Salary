package com.example.backend.payroll.domain.accrual.model;

import java.time.LocalDate;

public enum BonusPeriodicity {
    MONTHLY,
    QUARTERLY,
    ANNUAL,
    ONE_TIME,
    ;

    public boolean appliesTo(LocalDate periodStart, LocalDate periodEnd, LocalDate ruleStart) {
        if (ruleStart == null || periodStart == null || periodEnd == null) {
            return false;
        }
        return switch (this) {
            case MONTHLY -> true;
            case QUARTERLY -> {
                int m = periodEnd.getMonthValue();
                yield (m == 3 || m == 6 || m == 9 || m == 12)
                        && !periodEnd.isBefore(ruleStart);
            }
            case ANNUAL -> periodEnd.getMonthValue() == ruleStart.getMonthValue()
                    && periodEnd.getYear() >= ruleStart.getYear();
            case ONE_TIME -> !ruleStart.isBefore(periodStart) && !ruleStart.isAfter(periodEnd);
        };
    }
}
