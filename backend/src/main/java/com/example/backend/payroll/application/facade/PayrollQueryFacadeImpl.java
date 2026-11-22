package com.example.backend.payroll.application.facade;

import com.example.backend.payroll.api.PayrollQueryFacade;
import com.example.backend.payroll.api.dto.payroll.PayrollResult;
import com.example.backend.payroll.application.usecase.GetPayrollUseCase;
import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.shared.model.Period;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PayrollQueryFacadeImpl implements PayrollQueryFacade {
    private final GetPayrollUseCase getPayroll;

    @Override
    @Transactional(readOnly = true)
    public PayrollResult getById(Long id) {
        return toResult(getPayroll.getById(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<PayrollResult> getByPeriod(Period period) {
        return getPayroll.getByPeriod(period).stream().map(this::toResult).toList();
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
