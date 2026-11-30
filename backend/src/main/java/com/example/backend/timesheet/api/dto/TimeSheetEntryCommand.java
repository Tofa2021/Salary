package com.example.backend.timesheet.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record TimeSheetEntryCommand(LocalDate date, BigDecimal hours, String type) {
}
