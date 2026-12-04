package com.example.backend.payroll.application.usecase;

import com.example.backend.payroll.domain.core.exception.PayrollNotFoundException;
import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollStatus;
import com.example.backend.payroll.domain.core.port.PayrollRepository;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public class PayrollDeleteUseCase {
    private final PayrollRepository payrollRepository;

    public void execute(Long id) {
        Payroll payroll = payrollRepository.findById(id)
                .orElseThrow(() -> new PayrollNotFoundException(id));

        if (payroll.getStatus() != PayrollStatus.CANCELLED && payroll.getStatus() != PayrollStatus.DRAFT) {
            throw new IllegalArgumentException("Cannot delete payroll with status = " + payroll.getStatus());
        }

        payrollRepository.delete(payroll);
    }
}
