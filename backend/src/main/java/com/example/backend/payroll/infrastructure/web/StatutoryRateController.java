package com.example.backend.payroll.infrastructure.web;

import com.example.backend.payroll.api.StatutoryRateFacade;
import com.example.backend.payroll.api.dto.statutory.ChangeStatutoryRateCommand;
import com.example.backend.payroll.api.dto.statutory.ChangeStatutoryRatePeriodCommand;
import com.example.backend.payroll.api.dto.statutory.CreateStatutoryRateCommand;
import com.example.backend.payroll.api.dto.statutory.StatutoryRateResult;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.payroll.infrastructure.web.dto.ChangeStatutoryRatePeriodRequest;
import com.example.backend.payroll.infrastructure.web.dto.ChangeStatutoryRateRequest;
import com.example.backend.payroll.infrastructure.web.dto.CreateStatutoryRateRequest;
import com.example.backend.payroll.infrastructure.web.dto.MoneyRequest;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Currency;

import static org.springframework.format.annotation.DateTimeFormat.ISO.DATE;

@RestController
@RequestMapping("/api/v1/statutory-rates")
@RequiredArgsConstructor
public class StatutoryRateController {
    private final StatutoryRateFacade facade;

    private static Money toMoney(MoneyRequest request) {
        if (request == null || request.amount() == null) {
            return null;
        }
        String currencyCode = request.currency() != null && !request.currency().isBlank()
                ? request.currency()
                : "BYN";
        return Money.of(request.amount(), Currency.getInstance(currencyCode));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('rate.edit')")
    public StatutoryRateResult create(@RequestBody CreateStatutoryRateRequest request) {
        return facade.create(new CreateStatutoryRateCommand(
                request.code(),
                Percentage.of(request.rate()),
                toMoney(request.threshold()),
                new DateRange(request.validPeriodStart(), request.validPeriodEnd())
        ));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('payroll.view')")
    public StatutoryRateResult get(@PathVariable Long id) {
        return facade.getById(id);
    }

    @GetMapping("/actual")
    @PreAuthorize("hasAuthority('payroll.view')")
    public StatutoryRateResult actual(
            @RequestParam String code,
            @RequestParam @DateTimeFormat(iso = DATE) LocalDate date
    ) {
        return facade.getActual(code, date);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('payroll.view')")
    public PageResult<StatutoryRateResult> list(
            @RequestParam String code,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return facade.getAll(code, new PageRequest(page, size));
    }

    @PatchMapping("/{id}/rate")
    @PreAuthorize("hasAuthority('rate.edit')")
    public StatutoryRateResult changeRate(
            @PathVariable Long id,
            @RequestBody ChangeStatutoryRateRequest request
    ) {
        return facade.changeRate(id, new ChangeStatutoryRateCommand(
                Percentage.of(request.rate()),
                toMoney(request.threshold())
        ));
    }

    @PatchMapping("/{id}/period")
    @PreAuthorize("hasAuthority('rate.edit')")
    public StatutoryRateResult changePeriod(
            @PathVariable Long id,
            @RequestBody ChangeStatutoryRatePeriodRequest request
    ) {
        return facade.changePeriod(id, new ChangeStatutoryRatePeriodCommand(
                new DateRange(request.validPeriodStart(), request.validPeriodEnd())
        ));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('rate.edit')")
    public void delete(@PathVariable Long id) {
        facade.delete(id);
    }
}
