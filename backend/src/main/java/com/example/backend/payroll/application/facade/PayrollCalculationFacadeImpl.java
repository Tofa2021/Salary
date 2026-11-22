package com.example.backend.payroll.application.facade;

import com.example.backend.payroll.api.PayrollCalculationFacade;
import com.example.backend.payroll.api.dto.payroll.CalculatePayrollCommand;
import com.example.backend.payroll.api.dto.payroll.PayrollResult;
import com.example.backend.payroll.api.dto.payroll.RecalculatePayrollCommand;
import com.example.backend.payroll.application.usecase.CalculatePayrollUseCase;
import com.example.backend.payroll.application.usecase.RecalculatePayrollUseCase;
import com.example.backend.payroll.domain.core.model.Payroll;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PayrollCalculationFacadeImpl implements PayrollCalculationFacade {
    private final CalculatePayrollUseCase calculatePayroll;
    private final RecalculatePayrollUseCase recalculatePayroll;

    @Override
    @Transactional
    public PayrollResult calculate(CalculatePayrollCommand command) {
        Payroll payroll = calculatePayroll.execute(command);
        return toResult(payroll);
    }

    @Override
    @Transactional
    public PayrollResult recalculate(RecalculatePayrollCommand command) {
        Payroll payroll = recalculatePayroll.execute(command);
        return toResult(payroll);
    }

    private PayrollResult toResult(Payroll payroll) {
        return new PayrollResult(
                payroll.getId(),
                payroll.getEmployeeId(),
                payroll.getPeriod().year(),
                payroll.getPeriod().month(),
                payroll.getStatus().name(),
                payroll.getBase().amount(),
                payroll.getGross().amount(),
                payroll.getTax().amount(),
                payroll.getSocialEmployee().amount(),
                payroll.getDeductions(),
                payroll.getNet().amount(),
                payroll.getEmployerContributions().amount(),
                payroll.getEmployerCost().amount(),
                payroll.getCalculatedAt(),
                payroll.getApprovedAt(),
                payroll.getApprovedBy()
        );
    }
}
