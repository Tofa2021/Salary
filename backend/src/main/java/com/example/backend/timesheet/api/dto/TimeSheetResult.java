package com.example.backend.timesheet.api.dto;

import com.example.backend.timesheet.domain.model.TimeSheetStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

public record TimeSheetResult(
        Long id,
        Long contractId,
        LocalDate periodStart,
        LocalDate periodEnd,
        TimeSheetStatus status,
        List<TimeSheetEntryResult> entries,
        BigDecimal totalWorkedHours,
        Map<String, BigDecimal> surchargeHours,
        LocalDateTime approvedAt,
        Long approvedBy
) {
}
