package com.example.backend.timesheet.api.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;

public record TimeSheetSummaryResult(
        Long contractId,
        LocalDate periodStart,
        LocalDate periodEnd,
        BigDecimal totalWorkedHours,
        Map<String, BigDecimal> surchargeHours
) {
}
