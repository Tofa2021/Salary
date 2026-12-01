package com.example.backend.payroll.infrastructure.web;

import com.example.backend.payroll.api.dto.statutory.ChangeTaxScaleBracketsCommand;
import com.example.backend.payroll.api.dto.statutory.ChangeTaxScalePeriodCommand;
import com.example.backend.payroll.api.dto.statutory.CreateTaxScaleCommand;
import com.example.backend.payroll.api.dto.statutory.TaxScaleResult;
import com.example.backend.payroll.application.service.TaxScaleService;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/tax-scales")
@RequiredArgsConstructor
public class TaxScaleController {
    private final TaxScaleService service;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public TaxScaleResult create(@RequestBody CreateTaxScaleCommand command) {
        return service.create(command);
    }

    @GetMapping("/{id}")
    public TaxScaleResult getById(@PathVariable Long id) {
        return service.getById(id);
    }

    @GetMapping
    public PageResult<TaxScaleResult> getAll(
            @RequestParam(required = false) String code,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return service.getAll(code, new PageRequest(page, size));
    }

    @GetMapping("/actual")
    public TaxScaleResult getActual(
            @RequestParam String code,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return service.getActual(code, date);
    }

    @PatchMapping("/{id}/brackets")
    public TaxScaleResult changeBrackets(
            @PathVariable Long id,
            @RequestBody ChangeTaxScaleBracketsCommand command
    ) {
        return service.changeBrackets(id, command);
    }

    @PatchMapping("/{id}/period")
    public TaxScaleResult changePeriod(
            @PathVariable Long id,
            @RequestBody ChangeTaxScalePeriodCommand command
    ) {
        return service.changePeriod(id, command);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }
}
