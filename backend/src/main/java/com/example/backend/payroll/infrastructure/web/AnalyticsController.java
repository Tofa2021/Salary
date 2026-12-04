package com.example.backend.payroll.infrastructure.web;

import com.example.backend.payroll.api.dto.analytics.AnalyticsOverviewResult;
import com.example.backend.payroll.application.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;

@RestController
@RequestMapping("/api/v1/analytics")
@RequiredArgsConstructor
public class AnalyticsController {
    private final AnalyticsService analyticsService;

    @GetMapping("/overview")
    @PreAuthorize("hasAuthority('reports.view')")
    public AnalyticsOverviewResult overview(
            @RequestParam @DateTimeFormat(pattern = "yyyy-MM") YearMonth from,
            @RequestParam @DateTimeFormat(pattern = "yyyy-MM") YearMonth to,
            @RequestParam(required = false) Long departmentId,
            @RequestParam(required = false) Long positionId
    ) {
        return analyticsService.getOverview(from, to, departmentId, positionId);
    }
}
