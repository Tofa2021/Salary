package com.example.backend.timesheet.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

public record TimeSheetEntryCommand(
        LocalDate date,
        BigDecimal totalWorkedHours,
        Map<String, BigDecimal> surchargeHours,
        String type
) {
}
