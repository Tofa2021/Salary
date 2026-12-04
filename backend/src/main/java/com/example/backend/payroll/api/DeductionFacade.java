package com.example.backend.payroll.api;

import com.example.backend.payroll.api.dto.deduction.ChangeDeductionPeriodCommand;
import com.example.backend.payroll.api.dto.deduction.ChangeDeductionValueCommand;
import com.example.backend.payroll.api.dto.deduction.CreateDeductionCommand;
import com.example.backend.payroll.api.dto.deduction.DeductionResultDto;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;

public interface DeductionFacade {
    DeductionResultDto create(CreateDeductionCommand command);

    DeductionResultDto getById(Long id);

    DeductionResultDto changeValue(Long id, ChangeDeductionValueCommand command);

    DeductionResultDto changePeriod(Long id, ChangeDeductionPeriodCommand command);

    void delete(Long id);

    PageResult<DeductionResultDto> getAll(PageRequest pageRequest);

    PageResult<DeductionResultDto> getByContract(Long contractId, PageRequest pageRequest);
}
