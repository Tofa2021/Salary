package com.example.backend.timesheet.domain.exception;

import com.example.backend.shared.exception.AlreadyExistsException;

import java.time.LocalDate;

public class TimeSheetEntryAlreadyExists extends AlreadyExistsException {
    public TimeSheetEntryAlreadyExists(LocalDate date) {
        super("TimeSheetEntry", "date", date.toString());
    }
}
