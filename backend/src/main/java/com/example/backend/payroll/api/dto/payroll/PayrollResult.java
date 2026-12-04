package com.example.backend.payroll.api.dto.payroll;

import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollLine;
import com.example.backend.payroll.domain.core.model.PayrollLineType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record PayrollResult(
        Long id,
        Long contractId,
        Long employeeId,
        LocalDate periodStart,
        LocalDate periodEnd,
        String currency,
        String status,
        BigDecimal gross,
        BigDecimal withholdings,
        BigDecimal net,
        BigDecimal employerCost,
        List<PayrollLineView> lines,
        LocalDateTime calculatedAt,
        LocalDateTime approvedAt,
        Long approvedBy
) {
    public static PayrollResult from(Payroll payroll) {
        List<PayrollLineView> lineViews = payroll.getLines().stream()
                .map(PayrollLineView::from)
                .toList();

        return new PayrollResult(
                payroll.getId(),
                payroll.getContractId(),
                payroll.getEmployeeId(),
                payroll.getPeriod().start(),
                payroll.getPeriod().end(),
                payroll.getCurrency().getCurrencyCode(),
                payroll.getStatus().name(),
                payroll.getGross().amount(),
                payroll.getWithholdings().amount(),
                payroll.getNet().amount(),
                payroll.getEmployerCost().amount(),
                lineViews,
                payroll.getCalculatedAt(),
                payroll.getApprovedAt(),
                payroll.getApprovedBy()
        );
    }

    public record PayrollLineView(
            PayrollLineType type,
            String code,
            String description,
            BigDecimal amount
    ) {
        public static PayrollLineView from(PayrollLine line) {
            return new PayrollLineView(
                    line.type(),
                    line.code(),
                    line.description(),
                    line.amount().amount()
            );
        }
    }
}
