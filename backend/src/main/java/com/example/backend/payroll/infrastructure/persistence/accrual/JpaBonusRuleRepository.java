package com.example.backend.payroll.infrastructure.persistence.accrual;

import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.port.BonusRuleRepository;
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
    public List<BonusRule> findAllActiveByPositionOrContractOnDate(Long positionId, Long contractId, LocalDate date) {
        return bonusRuleSpringDataRepository.findAllActiveByPositionOrContractOnDate(positionId, contractId, date)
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
                entity.getFixedAmount() != null && entity.getCurrency() != null
                        ? Money.of(entity.getFixedAmount(), Currency.getInstance(entity.getCurrency()))
                        : null,
                entity.getPercentage() != null ? Percentage.of(entity.getPercentage()) : null,
                entity.getRatePerUnit() != null ? entity.getRatePerUnit() : null,
                entity.getPositionId(),
                entity.getContractId(),
                entity.getValidFrom(),
                entity.getValidTo()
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
        entity.setContractId(rule.getContractId());
        entity.setValidFrom(rule.getValidFrom());
        entity.setValidTo(rule.getValidTo());
        return entity;
    }
}
