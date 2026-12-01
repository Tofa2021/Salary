package com.example.backend.payroll.infrastructure.persistance.accrual;

import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.port.BonusRuleRepository;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Currency;
import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class JpaBonusRuleRepository implements BonusRuleRepository {
    private final BonusRuleSpringDataRepository bonusRuleSpringDataRepository;

    @Override
    public List<BonusRule> findAllActiveByPositionOrEmployeeOnDate(Long positionId, Long employeeId, LocalDate date) {
        return bonusRuleSpringDataRepository.findAllActiveByPositionOrEmployeeOnDate(positionId, employeeId, date)
                .stream()
                .map(this::toDomain)
                .toList();
    }

    @Override
    public BonusRule save(BonusRule rule) {
        return toDomain(bonusRuleSpringDataRepository.save(toEntity(rule)));
    }

    @Override
    public Optional<BonusRule> findById(Long id) {
        return bonusRuleSpringDataRepository.findById(id).map(this::toDomain);
    }

    @Override
    public PageResult<BonusRule> findAll(PageRequest pageRequest) {
        return toPageResult(bonusRuleSpringDataRepository.findAll(toPageable(pageRequest)));
    }

    @Override
    public void delete(BonusRule rule) {
        if (rule != null && rule.getId() != null) {
            bonusRuleSpringDataRepository.deleteById(rule.getId());
        }
    }

    private Pageable toPageable(PageRequest request) {
        return org.springframework.data.domain.PageRequest.of(request.page(), request.size());
    }

    private PageResult<BonusRule> toPageResult(Page<BonusRuleJpaEntity> page) {
        return new PageResult<>(
                page.getContent().stream().map(this::toDomain).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements()
        );
    }

    private BonusRule toDomain(BonusRuleJpaEntity entity) {
        return BonusRule.rehydrate(
                entity.getId(),
                entity.getName(),
                entity.getType(),
                entity.getPeriodicity(),
                entity.getPercentage() != null ? Percentage.of(entity.getPercentage()) : null,
                entity.getFixedAmount() != null && entity.getCurrency() != null
                        ? Money.of(entity.getFixedAmount(), Currency.getInstance(entity.getCurrency()))
                        : null,
                entity.getRatePerUnit() != null ? entity.getRatePerUnit() : null,
                entity.getPositionId(),
                entity.getEmployeeId(),
                new DateRange(entity.getValidFrom(), entity.getValidTo())
        );
    }

    private BonusRuleJpaEntity toEntity(BonusRule rule) {
        BonusRuleJpaEntity entity = new BonusRuleJpaEntity();
        entity.setId(rule.getId());
        entity.setName(rule.getName());
        entity.setType(rule.getType());
        entity.setPeriodicity(rule.getPeriodicity());
        entity.setPercentage(rule.getPercentage() != null ? rule.getPercentage().value() : null);
        if (rule.getFixedAmount() != null) {
            entity.setFixedAmount(rule.getFixedAmount().amount());
            entity.setCurrency(rule.getFixedAmount().currency().getCurrencyCode());
        }
        entity.setRatePerUnit(rule.getRatePerUnit());
        entity.setPositionId(rule.getPositionId());
        entity.setEmployeeId(rule.getEmployeeId());
        entity.setValidFrom(rule.getValidPeriod().start());
        entity.setValidTo(rule.getValidPeriod().end());
        return entity;
    }
}
