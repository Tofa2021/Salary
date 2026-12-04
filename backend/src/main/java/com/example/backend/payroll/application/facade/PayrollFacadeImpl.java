package com.example.backend.payroll.application.facade;

import com.example.backend.payroll.api.PayrollFacade;
import com.example.backend.payroll.application.usecase.PayrollDeleteUseCase;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PayrollFacadeImpl implements PayrollFacade {
    private final PayrollDeleteUseCase payrollDeleteUseCase;

    @Override
    @Transactional
    public void delete(Long id) {
        payrollDeleteUseCase.execute(id);
    }
}
