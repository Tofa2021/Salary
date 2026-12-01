package com.example.backend.payroll.application.service;

import com.example.backend.payroll.api.dto.bonusrule.*;
import com.example.backend.payroll.domain.accrual.exception.BonusRuleNotFoundException;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.port.BonusRuleRepository;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;

@RequiredArgsConstructor
public class BonusRuleService {
    private final BonusRuleRepository bonusRuleRepository;

    public BonusRuleResult create(CreateBonusRuleCommand command) {
        BonusRule rule = BonusRule.create(
                command.name(),
                command.type(),
                command.periodicity(),
                command.fixedAmount(),
                command.percentage(),
                command.ratePerUnit(),
                command.positionId(),
                command.employeeId(),
                command.validPeriod().start(),
                command.validPeriod().end()
        );
        return toResult(bonusRuleRepository.save(rule));
    }

    public BonusRuleResult getById(Long id) {
        return toResult(findById(id));
    }

    public PageResult<BonusRuleResult> getAll(PageRequest pageRequest) {
        return bonusRuleRepository.findAll(pageRequest).map(this::toResult);
    }

    public BonusRuleResult changeBinding(Long id, ChangeBonusRuleBindingCommand command) {
        BonusRule rule = findById(id);
//        if (command.positionId() != null) { TODO
//            rule.bindToPosition(command.positionId());
//        } else {
//            rule.bindToEmployee(command.employeeId());
//        }
        return toResult(bonusRuleRepository.save(rule));
    }

    public BonusRuleResult changeValue(Long id, ChangeBonusRuleValueCommand command) {
        BonusRule rule = findById(id);
//        rule.changeValue(command.type(), command.percentage(), command.fixedAmount(), command.ratePerUnit()); TODO
        return toResult(bonusRuleRepository.save(rule));
    }

    public BonusRuleResult changePeriod(Long id, ChangeBonusRulePeriodCommand command) {
        BonusRule rule = findById(id);
//        rule.changeValidPeriod(command.validPeriod()); TODO
        return toResult(bonusRuleRepository.save(rule));
    }

    public void delete(Long id) {
        bonusRuleRepository.delete(findById(id));
    }

    private BonusRule findById(Long id) {
        return bonusRuleRepository.findById(id)
                .orElseThrow(() -> new BonusRuleNotFoundException(id));
    }

    private BonusRuleResult toResult(BonusRule rule) {
        return new BonusRuleResult(
                rule.getId(),
                rule.getName(),
                rule.getPositionId(),
                rule.getType().name(),
                rule.getPeriodicity().name(),
                rule.getPercentage() != null ? rule.getPercentage().value() : null,
                rule.getFixedAmount() != null ? rule.getFixedAmount().amount() : null,
                rule.getRatePerUnit() != null ? rule.getRatePerUnit() : null,
                rule.getValidFrom(),
                rule.getValidTo()
        );
    }
}
