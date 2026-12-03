package com.example.backend.payroll.infrastructure.web;

import com.example.backend.payroll.api.BonusRuleFacade;
import com.example.backend.payroll.api.dto.bonusrule.*;
import com.example.backend.payroll.domain.accrual.model.BonusPeriodicity;
import com.example.backend.payroll.domain.accrual.model.BonusType;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.payroll.infrastructure.web.dto.CreateBonusRuleRequest;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Currency;

@RestController
@RequestMapping("/api/v1/bonus-rules")
@RequiredArgsConstructor
public class BonusRuleController {
    private final BonusRuleFacade bonusRuleFacade;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('rate.edit')")
    public BonusRuleResult create(@RequestBody CreateBonusRuleRequest request) {
        return bonusRuleFacade.create(new CreateBonusRuleCommand(
                request.name(),
                BonusType.valueOf(request.type()),
                BonusPeriodicity.valueOf(request.periodicity()),
                Percentage.of(request.percentage()),
                request.fixedAmount() != null ? Money.of(request.fixedAmount(), Currency.getInstance("BYN")) : null,
                request.ratePerUnit(),
                request.contractId(),
                request.positionId(),
                new DateRange(request.validPeriodStart(), request.validPeriodEnd())
        ));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('payroll.view')")
    public BonusRuleResult get(@PathVariable Long id) {
        return bonusRuleFacade.getById(id);
    }

    @GetMapping
    @PreAuthorize("hasAuthority('payroll.view')")
    public PageResult<BonusRuleResult> list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return bonusRuleFacade.getAll(new PageRequest(page, size));
    }

    @PatchMapping("/{id}/binding")
    @PreAuthorize("hasAuthority('rate.edit')")
    public BonusRuleResult changeBinding(
            @PathVariable Long id,
            @RequestBody ChangeBonusRuleBindingCommand command
    ) {
        return bonusRuleFacade.changeBinding(id, command);
    }

    @PatchMapping("/{id}/value")
    @PreAuthorize("hasAuthority('rate.edit')")
    public BonusRuleResult changeValue(
            @PathVariable Long id,
            @RequestBody ChangeBonusRuleValueCommand command
    ) {
        return bonusRuleFacade.changeValue(id, command);
    }

    @PatchMapping("/{id}/period")
    @PreAuthorize("hasAuthority('rate.edit')")
    public BonusRuleResult changePeriod(
            @PathVariable Long id,
            @RequestBody ChangeBonusRulePeriodCommand command
    ) {
        return bonusRuleFacade.changePeriod(id, command);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('rate.edit')")
    public void delete(@PathVariable Long id) {
        bonusRuleFacade.delete(id);
    }
}
