package com.example.backend.payroll.domain.shared.model;

import com.example.backend.payroll.domain.shared.exception.InvalidDateRangeException;

import java.time.LocalDate;

public record DateRange(LocalDate from, LocalDate to) {
    public DateRange {
        if (from == null) {
            throw new InvalidDateRangeException("from is required");
        }
        if (to != null && to.isBefore(from)) {
            throw new InvalidDateRangeException("to must not be before from");
        }
    }

    public static DateRange of(LocalDate from, LocalDate to) {
        return new DateRange(from, to);
    }

    public static DateRange openEnded(LocalDate from) {
        return new DateRange(from, null);
    }

    public boolean contains(LocalDate date) {
        if (date == null) {
            return false;
        }
        return !date.isBefore(from) && (to == null || !date.isAfter(to));
    }

    public boolean overlaps(DateRange other) {
        if (other == null) {
            return false;
        }
        boolean startsBeforeOtherEnds = other.to == null || !this.from.isAfter(other.to);
        boolean endsAfterOtherStarts = this.to == null || !this.to.isBefore(other.from);
        return startsBeforeOtherEnds && endsAfterOtherStarts;
    }
}
