package com.example.backend.payroll.domain.shared.model;

import com.example.backend.payroll.domain.shared.exception.InvalidDateRangeException;

import java.time.LocalDate;
import java.util.Objects;

public record DateRange(LocalDate start, LocalDate end) {
    public DateRange {
        if (start == null) {
            throw new InvalidDateRangeException("start must not be null");
        }
        if (end != null && end.isBefore(start)) {
            throw new InvalidDateRangeException("end must not be before start");
        }
    }

    public static DateRange of(LocalDate start, LocalDate end) {
        return new DateRange(start, end);
    }

    public boolean isIndefinite() {
        return end == null;
    }

    public boolean contains(LocalDate date) {
        Objects.requireNonNull(date, "date must not be null");
        if (date.isBefore(start)) {
            return false;
        }
        return end == null || !date.isAfter(end);
    }

    public boolean overlaps(DateRange other) {
        Objects.requireNonNull(other, "other must not be null");
        boolean startsBeforeOtherEnd = other.end == null || !start.isAfter(other.end);
        boolean endsAfterOtherStart = end == null || !other.start.isAfter(end);
        return startsBeforeOtherEnd && endsAfterOtherStart;
    }
}
