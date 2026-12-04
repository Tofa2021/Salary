package com.example.backend.payroll.application.usecase;

import com.example.backend.payroll.api.dto.payroll.CalculatePayrollCommand;
import com.example.backend.payroll.api.dto.payroll.RecalculatePayrollCommand;
import com.example.backend.payroll.domain.core.exception.PayrollAlreadyApprovedException;
import com.example.backend.payroll.domain.core.exception.PayrollNotFoundException;
import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollStatus;
import com.example.backend.payroll.domain.core.port.PayrollRepository;
import com.example.backend.payroll.domain.shared.model.Period;
import lombok.RequiredArgsConstructor;

import java.time.LocalDate;

@RequiredArgsConstructor
public class RecalculatePayrollUseCase {
    private final PayrollRepository payrollRepository;
    private final CalculatePayrollUseCase calculatePayroll;

    public Payroll execute(RecalculatePayrollCommand command) {
        Payroll existing = payrollRepository.findById(command.payrollId())
                .orElseThrow(() -> new PayrollNotFoundException(command.payrollId()));

        if (existing.getStatus() == PayrollStatus.APPROVED
                || existing.getStatus() == PayrollStatus.PAID
                || existing.getStatus() == PayrollStatus.CANCELLED) {
            throw new PayrollAlreadyApprovedException(command.payrollId());
        }

        LocalDate start = existing.getPeriod().start();
        Period period = Period.of(start.getYear(), start.getMonthValue());

        return calculatePayroll.execute(new CalculatePayrollCommand(
                existing.getContractId(),
                period
        ));
    }
}
