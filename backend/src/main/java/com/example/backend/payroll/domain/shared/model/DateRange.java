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
        if (end.isBefore(start)) {
            throw new InvalidDateRangeException("end must not be before start");
        }
    }

    public static DateRange of(LocalDate start, LocalDate end) {
        return new DateRange(start, end);
    }

    public boolean contains(LocalDate date) {
        Objects.requireNonNull(date, "date must not be null");
        return !date.isBefore(start) && !date.isAfter(end);
    }

    public boolean overlaps(DateRange other) {
        Objects.requireNonNull(other, "other must not be null");
        return !start.isAfter(other.end) && !end.isBefore(other.start);
    }
}
