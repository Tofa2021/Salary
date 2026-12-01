package com.example.backend.payroll.domain.core.model;

import com.example.backend.payroll.domain.core.exception.InvalidPayrollException;
import com.example.backend.payroll.domain.core.exception.InvalidPayrollStatusException;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import lombok.Getter;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Currency;
import java.util.List;

@Getter
public class Payroll {
    private Long id;
    private Long contractId;
    private Long employeeId;
    private DateRange period;
    private Currency currency;
    private PayrollStatus status;
    private List<PayrollLine> lines;
    private Money gross;
    private Money withholdings;
    private Money net;
    private Money employerCost;
    private LocalDateTime calculatedAt;
    private LocalDateTime approvedAt;
    private Long approvedBy;
    private LocalDateTime paidAt;

    private Payroll() {
    }

    public static Payroll createDraft(Long contractId, Long employeeId, DateRange period, Currency currency) {
        if (contractId == null) {
            throw new InvalidPayrollException("contractId is required");
        }
        if (employeeId == null) {
            throw new InvalidPayrollException("employeeId is required");
        }
        if (period == null) {
            throw new InvalidPayrollException("period is required");
        }
        if (currency == null) {
            throw new InvalidPayrollException("currency is required");
        }

        Payroll payroll = new Payroll();
        payroll.contractId = contractId;
        payroll.employeeId = employeeId;
        payroll.period = period;
        payroll.currency = currency;
        payroll.status = PayrollStatus.DRAFT;
        payroll.lines = new ArrayList<>();
        payroll.recalculateTotals();
        return payroll;
    }

    public static Payroll rehydrate(
            Long id,
            Long contractId,
            Long employeeId,
            DateRange period,
            Currency currency,
            PayrollStatus status,
            List<PayrollLine> lines,
            LocalDateTime calculatedAt,
            LocalDateTime approvedAt,
            Long approvedBy,
            LocalDateTime paidAt
    ) {
        Payroll payroll = new Payroll();
        payroll.id = id;
        payroll.contractId = contractId;
        payroll.employeeId = employeeId;
        payroll.period = period;
        payroll.currency = currency;
        payroll.status = status;
        payroll.lines = new ArrayList<>(lines != null ? lines : List.of());
        payroll.calculatedAt = calculatedAt;
        payroll.approvedAt = approvedAt;
        payroll.approvedBy = approvedBy;
        payroll.paidAt = paidAt;
        payroll.recalculateTotals();
        return payroll;
    }

    public void replaceLines(List<PayrollLine> newLines, LocalDateTime calculatedAt) {
        ensureMutable();
        if (calculatedAt == null) {
            throw new InvalidPayrollException("calculatedAt is required");
        }
        List<PayrollLine> validated = new ArrayList<>();
        if (newLines != null) {
            for (PayrollLine line : newLines) {
                if (!line.amount().currency().equals(currency)) {
                    throw new InvalidPayrollException("line currency must match payslip currency");
                }
                validated.add(line);
            }
        }
        this.lines = validated;
        this.calculatedAt = calculatedAt;
        this.status = PayrollStatus.CALCULATED;
        recalculateTotals();
    }

    public void approve(Long approvedBy, LocalDateTime approvedAt) {
        if (status != PayrollStatus.CALCULATED) {
            throw new InvalidPayrollStatusException(id, status, PayrollStatus.APPROVED);
        }
        if (approvedBy == null || approvedAt == null) {
            throw new InvalidPayrollException("approvedBy and approvedAt are required");
        }
        this.approvedBy = approvedBy;
        this.approvedAt = approvedAt;
        this.status = PayrollStatus.APPROVED;
    }

    public void markPaid(LocalDateTime paidAt) {
        if (status != PayrollStatus.APPROVED) {
            throw new InvalidPayrollStatusException(id, status, PayrollStatus.PAID);
        }
        if (paidAt == null) {
            throw new InvalidPayrollException("paidAt is required");
        }
        this.paidAt = paidAt;
        this.status = PayrollStatus.PAID;
    }

    public void cancel() {
        if (status == PayrollStatus.PAID) {
            throw new InvalidPayrollStatusException(id, status, PayrollStatus.CANCELLED);
        }
        this.status = PayrollStatus.CANCELLED;
    }

    public List<PayrollLine> getLines() {
        return Collections.unmodifiableList(lines);
    }

    private void ensureMutable() {
        if (status == PayrollStatus.APPROVED || status == PayrollStatus.PAID || status == PayrollStatus.CANCELLED) {
            throw new InvalidPayrollStatusException(id, status, PayrollStatus.CALCULATED);
        }
    }

    private void recalculateTotals() {
        Money zero = Money.zero(currency);
        Money grossAcc = zero;
        Money withholdingsAcc = zero;
        Money employerContribAcc = zero;

        for (PayrollLine line : lines) {
            switch (line.type()) {
                case BASE, OVERTIME, NIGHT, HOLIDAY, BONUS -> grossAcc = grossAcc.add(line.amount());
                case STATUTORY_WITHHOLDING, DEDUCTION -> withholdingsAcc = withholdingsAcc.add(line.amount());
                case EMPLOYER_CONTRIBUTION -> employerContribAcc = employerContribAcc.add(line.amount());
            }
        }

        Money rawNet = grossAcc.subtract(withholdingsAcc);
        Money netAcc = rawNet.isNegative() ? zero : rawNet;

        this.gross = grossAcc;
        this.withholdings = withholdingsAcc;
        this.net = netAcc;
        this.employerCost = grossAcc.add(employerContribAcc);
    }
}
