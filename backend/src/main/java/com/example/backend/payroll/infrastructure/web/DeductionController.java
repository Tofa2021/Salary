package com.example.backend.payroll.infrastructure.web;

import com.example.backend.payroll.api.DeductionFacade;
import com.example.backend.payroll.api.dto.deduction.ChangeDeductionPeriodCommand;
import com.example.backend.payroll.api.dto.deduction.ChangeDeductionValueCommand;
import com.example.backend.payroll.api.dto.deduction.CreateDeductionCommand;
import com.example.backend.payroll.api.dto.deduction.DeductionResultDto;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/deductions")
@RequiredArgsConstructor
public class DeductionController {
    private final DeductionFacade facade;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public DeductionResultDto create(@RequestBody CreateDeductionCommand command) {
        return facade.create(command);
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
            @RequestBody ChangeDeductionValueCommand command
    ) {
        return facade.changeValue(id, command);
    }

    @PatchMapping("/{id}/period")
    public DeductionResultDto changePeriod(
            @PathVariable Long id,
            @RequestBody ChangeDeductionPeriodCommand command
    ) {
        return facade.changePeriod(id, command);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        facade.delete(id);
    }
}
