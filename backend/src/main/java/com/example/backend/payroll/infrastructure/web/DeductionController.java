package com.example.backend.payroll.infrastructure.web;

import com.example.backend.payroll.api.DeductionFacade;
import com.example.backend.payroll.api.dto.deduction.ChangeDeductionPeriodCommand;
import com.example.backend.payroll.api.dto.deduction.ChangeDeductionValueCommand;
import com.example.backend.payroll.api.dto.deduction.CreateDeductionCommand;
import com.example.backend.payroll.api.dto.deduction.DeductionResultDto;
import com.example.backend.payroll.domain.deduction.model.DeductionBase;
import com.example.backend.payroll.domain.deduction.model.DeductionType;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.payroll.infrastructure.web.dto.ChangeDeductionPeriodRequest;
import com.example.backend.payroll.infrastructure.web.dto.ChangeDeductionValueRequest;
import com.example.backend.payroll.infrastructure.web.dto.CreateDeductionRequest;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.Currency;

@RestController
@RequestMapping("/api/v1/deductions")
@RequiredArgsConstructor
public class DeductionController {
    private final DeductionFacade facade;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DeductionResultDto create(@RequestBody CreateDeductionRequest request) {
        return facade.create(new CreateDeductionCommand(
                request.contractId(),
                DeductionType.valueOf(request.type()),
                request.description(),
                request.percentage() == null ? null : Percentage.of(request.percentage()),
                request.fixedAmount() == null
                        ? null
                        : Money.of(request.fixedAmount(), Currency.getInstance("BYN")),
                request.deductionBase() == null
                        ? null
                        : DeductionBase.valueOf(request.deductionBase()),
                new DateRange(request.validPeriodStart(), request.validPeriodEnd())
        ));
    }

    @GetMapping("/{id}")
    public DeductionResultDto getById(@PathVariable Long id) {
        return facade.getById(id);
    }

    @GetMapping
    public PageResult<DeductionResultDto> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return facade.getAll(new PageRequest(page, size));
    }

    @GetMapping("/contract/{contractId}")
    public PageResult<DeductionResultDto> getByContract(
            @PathVariable Long contractId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return facade.getByContract(contractId, new PageRequest(page, size));
    }

    @PatchMapping("/{id}/value")
    public DeductionResultDto changeValue(
            @PathVariable Long id,
            @RequestBody ChangeDeductionValueRequest request
    ) {
        return facade.changeValue(id, new ChangeDeductionValueCommand(
                DeductionType.valueOf(request.type()),
                request.description(),
                request.percentage() == null ? null : Percentage.of(request.percentage()),
                request.fixedAmount() == null ? null : Money.of(request.fixedAmount(), Currency.getInstance("BYN")),
                request.deductionBase() == null ? null : DeductionBase.valueOf(request.deductionBase())
        ));
    }

    @PatchMapping("/{id}/period")
    public DeductionResultDto changePeriod(
            @PathVariable Long id,
            @RequestBody ChangeDeductionPeriodRequest request
    ) {
        return facade.changePeriod(id, new ChangeDeductionPeriodCommand(new DateRange(request.validPeriodStart(), request.validPeriodEnd())));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        facade.delete(id);
    }
}
