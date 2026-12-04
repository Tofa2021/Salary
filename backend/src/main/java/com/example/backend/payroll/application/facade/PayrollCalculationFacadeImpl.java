package com.example.backend.payroll.application.facade;

import com.example.backend.payroll.api.PayrollCalculationFacade;
import com.example.backend.payroll.api.dto.payroll.CalculatePayrollCommand;
import com.example.backend.payroll.api.dto.payroll.PayrollResult;
import com.example.backend.payroll.api.dto.payroll.RecalculatePayrollCommand;
import com.example.backend.payroll.application.usecase.CalculatePayrollUseCase;
import com.example.backend.payroll.application.usecase.RecalculatePayrollUseCase;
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
        return PayrollResult.from(calculatePayroll.execute(command));
    }

    @Override
    @Transactional
    public PayrollResult recalculate(RecalculatePayrollCommand command) {
        return PayrollResult.from(recalculatePayroll.execute(command));
    }
}
