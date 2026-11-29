package com.example.backend.payroll.application.facade;

import com.example.backend.payroll.api.PayrollApprovalFacade;
import com.example.backend.payroll.api.dto.payroll.ApprovePayrollCommand;
import com.example.backend.payroll.api.dto.payroll.CancelPayrollCommand;
import com.example.backend.payroll.api.dto.payroll.PayrollResult;
import com.example.backend.payroll.application.usecase.ApprovePayrollUseCase;
import com.example.backend.payroll.application.usecase.CancelPayrollUseCase;
import com.example.backend.payroll.domain.core.model.Payroll;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PayrollApprovalFacadeImpl implements PayrollApprovalFacade {
    private final ApprovePayrollUseCase approvePayroll;
    private final CancelPayrollUseCase cancelPayroll;

    @Override
    @Transactional
    public PayrollResult approve(ApprovePayrollCommand command) {
        return toResult(approvePayroll.execute(command));
    }

    @Override
    @Transactional
    public PayrollResult cancel(CancelPayrollCommand command) {
        return toResult(cancelPayroll.execute(command));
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
