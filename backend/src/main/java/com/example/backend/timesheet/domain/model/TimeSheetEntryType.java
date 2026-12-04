package com.example.backend.timesheet.domain.model;

import lombok.Getter;

@Getter
public enum TimeSheetEntryType {
    WORK(false),
    SICK(true),
    VACATION(true),
    DAY_OFF(true);

    private final boolean absence;

    TimeSheetEntryType(boolean absence) {
        this.absence = absence;
    }

    public static TimeSheetEntryType from(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("TimeSheetEntryType is required");
        }
        return valueOf(value.trim().toUpperCase());
    }

    public boolean isWorking() {
        return !absence;
    }
}
