package com.example.backend.payroll.api.dto.analytics;

import java.util.List;

public record AnalyticsOverviewResult(
        KpiSummary kpi,
        List<TrendPointResult> trend,
        List<BreakdownResult> byDepartment,
        List<BreakdownResult> byPosition,
        List<TopEmployeeResult> topEmployees
) {
}
