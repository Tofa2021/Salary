package com.example.backend.payroll.infrastructure.persistence.statutory;

import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import com.example.backend.payroll.domain.statutory.model.TaxBracket;
import com.example.backend.payroll.domain.statutory.model.TaxScale;
import com.example.backend.payroll.domain.statutory.port.TaxScaleRepository;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Currency;
import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
public class JpaTaxScaleRepository implements TaxScaleRepository {
    private final SpringDataTaxScaleRepository repository;

    @Override
    public Optional<TaxScale> findActiveByCodeOnDate(String code, LocalDate date) {
        return repository.findActiveByCodeOnDate(code, date).map(this::toDomain);
    }

    @Override
    public boolean existsOverlapping(String code, DateRange period, Long excludeId) {
        return repository.existsOverlapping(code, period.start(), period.end(), excludeId);
    }

    @Override
    public TaxScale save(TaxScale scale) {
        return toDomain(repository.save(toEntity(scale)));
    }

    @Override
    public void delete(TaxScale scale) {
        repository.delete(toEntity(scale));
    }

    @Override
    public Optional<TaxScale> findById(Long id) {
        return repository.findById(id).map(this::toDomain);
    }

    @Override
    public PageResult<TaxScale> findByCode(String code, PageRequest pageRequest) {
        return toPageResult(repository.findByCode(code, toPageable(pageRequest)));
    }

    @Override
    public PageResult<TaxScale> findAll(PageRequest pageRequest) {
        return toPageResult(repository.findAll(toPageable(pageRequest)));
    }

    private Pageable toPageable(PageRequest request) {
        return org.springframework.data.domain.PageRequest.of(request.page(), request.size());
    }

    private PageResult<TaxScale> toPageResult(Page<TaxScaleJpaEntity> page) {
        return new PageResult<>(
                page.getContent().stream().map(this::toDomain).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements()
        );
    }

    private TaxScale toDomain(TaxScaleJpaEntity entity) {
        List<TaxBracket> brackets = entity.getBrackets().stream()
                .map(b -> {
                    Currency currency = Currency.getInstance(b.getCurrency());
                    return new TaxBracket(
                            Money.of(b.getLowerBound(), currency),
                            b.getUpperBound() != null ? Money.of(b.getUpperBound(), currency) : null,
                            Percentage.of(b.getRate())
                    );
                })
                .toList();

        return TaxScale.rehydrate(
                entity.getId(),
                entity.getCode(),
                entity.getName(),
                brackets,
                new DateRange(entity.getValidFrom(), entity.getValidTo())
        );
    }

    private TaxScaleJpaEntity toEntity(TaxScale scale) {
        TaxScaleJpaEntity entity = new TaxScaleJpaEntity();
        entity.setId(scale.getId());
        entity.setCode(scale.getCode());
        entity.setName(scale.getName());
        entity.setValidFrom(scale.getValidPeriod().start());
        entity.setValidTo(scale.getValidPeriod().end());

        List<TaxScaleBracketJpaEntity> bracketEntities = new ArrayList<>();
        List<TaxBracket> brackets = scale.getBrackets();
        for (int i = 0; i < brackets.size(); i++) {
            TaxBracket b = brackets.get(i);
            TaxScaleBracketJpaEntity bEntity = new TaxScaleBracketJpaEntity();
            bEntity.setScale(entity);
            bEntity.setSortOrder(i);
            bEntity.setLowerBound(b.lowerBound().amount());
            bEntity.setUpperBound(b.upperBound() != null ? b.upperBound().amount() : null);
            bEntity.setRate(b.rate().value());
            bEntity.setCurrency(b.currency().getCurrencyCode());
            bracketEntities.add(bEntity);
        }
        entity.setBrackets(bracketEntities);
        return entity;
    }
}
