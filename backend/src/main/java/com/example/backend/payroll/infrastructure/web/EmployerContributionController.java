package com.example.backend.payroll.infrastructure.web;

import com.example.backend.payroll.api.EmployerContributionFacade;
import com.example.backend.payroll.api.dto.employer.ChangeEmployerContributionPeriodCommand;
import com.example.backend.payroll.api.dto.employer.ChangeEmployerContributionRateCommand;
import com.example.backend.payroll.api.dto.employer.CreateEmployerContributionCommand;
import com.example.backend.payroll.api.dto.employer.EmployerContributionResult;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.payroll.infrastructure.web.dto.ChangeContributionRateRequest;
import com.example.backend.payroll.infrastructure.web.dto.ChangeEmployerContributionPeriodRequest;
import com.example.backend.payroll.infrastructure.web.dto.CreateContributionRequest;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

import static org.springframework.format.annotation.DateTimeFormat.ISO.DATE;

@RestController
@RequestMapping("/api/v1/employer-contributions")
@RequiredArgsConstructor
public class EmployerContributionController {
    private final EmployerContributionFacade facade;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('rate.edit')")
    public EmployerContributionResult create(@RequestBody CreateContributionRequest request) {
        return facade.create(new CreateEmployerContributionCommand(
                request.code(),
                Percentage.of(request.rate()),
                new DateRange(request.validFrom(), request.validTo())
        ));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('payroll.view')")
    public EmployerContributionResult get(@PathVariable Long id) {
        return facade.getById(id);
    }

    @GetMapping("/active")
    @PreAuthorize("hasAuthority('payroll.view')")
    public List<EmployerContributionResult> getAllActiveOnDate(@RequestParam @DateTimeFormat(iso = DATE) LocalDate date) {
        return facade.getAllActiveOnDate(date);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('payroll.view')")
    public PageResult<EmployerContributionResult> getAll(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return facade.getAll(new PageRequest(page, size));
    }

    @PatchMapping("/{id}/rate")
    @PreAuthorize("hasAuthority('rate.edit')")
    public EmployerContributionResult changeRate(
            @PathVariable Long id,
            @RequestBody ChangeContributionRateRequest request
    ) {
        return facade.changeRate(id, new ChangeEmployerContributionRateCommand(Percentage.of(request.rate())));
    }

    @PatchMapping("/{id}/period")
    @PreAuthorize("hasAuthority('rate.edit')")
    public EmployerContributionResult changePeriod(
            @PathVariable Long id,
            @RequestBody ChangeEmployerContributionPeriodRequest request
    ) {
        return facade.changePeriod(id, new ChangeEmployerContributionPeriodCommand(new DateRange(
                request.validPeriodStart(),
                request.validPeriodEnd()
        )));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('rate.edit')")
    public void delete(@PathVariable Long id) {
        facade.delete(id);
    }
}
