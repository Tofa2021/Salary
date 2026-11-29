package com.example.backend.payroll.domain.accrual.model;

import java.time.LocalDate;

public enum BonusPeriodicity {
    MONTHLY,
    QUARTERLY,
    ANNUAL,
    ONE_TIME,
    ;

    public boolean appliesTo(LocalDate periodStart, LocalDate periodEnd, LocalDate ruleStart) {
        int month = periodEnd.getMonthValue();
        return switch (this) {
            case MONTHLY -> true;
            case QUARTERLY -> month % 3 == 0;
            case ANNUAL -> month == 12;
            case ONE_TIME -> !ruleStart.isBefore(periodStart) && !ruleStart.isAfter(periodEnd);
        };
    }
}
