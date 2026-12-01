package com.example.backend.payroll.infrastructure.persistance.deduction;

import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.deduction.model.DeductionBase;
import com.example.backend.payroll.domain.deduction.port.DeductionRepository;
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
public class JpaDeductionRepository implements DeductionRepository {
    private final SpringDataDeductionRepository springDataDeductionRepository;

    @Override
    public List<Deduction> findActiveByContractOnDate(Long contractId, LocalDate date) {
        return springDataDeductionRepository.findActiveByContractOnDate(contractId, date).stream()
                .map(this::toDomain)
                .toList();
    }

    @Override
    public Deduction save(Deduction deduction) {
        return toDomain(springDataDeductionRepository.save(toEntity(deduction)));
    }

    @Override
    public void delete(Deduction deduction) {
        springDataDeductionRepository.delete(toEntity(deduction));
    }

    @Override
    public Optional<Deduction> findById(Long id) {
        return springDataDeductionRepository.findById(id).map(this::toDomain);
    }

    @Override
    public PageResult<Deduction> findByContract(Long contractId, PageRequest pageRequest) {
        return toPageResult(springDataDeductionRepository.findByContractId(contractId, toPageable(pageRequest)));
    }

    @Override
    public PageResult<Deduction> findAll(PageRequest pageRequest) {
        return toPageResult(springDataDeductionRepository.findAll(toPageable(pageRequest)));
    }

    private Pageable toPageable(PageRequest request) {
        return org.springframework.data.domain.PageRequest.of(request.page(), request.size());
    }

    private PageResult<Deduction> toPageResult(Page<DeductionJpaEntity> page) {
        return new PageResult<>(
                page.getContent().stream().map(this::toDomain).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements()
        );
    }

    private Deduction toDomain(DeductionJpaEntity entity) {
        return Deduction.rehydrate(
                entity.getId(),
                entity.getContractId(),
                entity.getType(),
                entity.getDescription(),
                entity.getPercentage() != null ? Percentage.of(entity.getPercentage()) : null,
                entity.getFixedAmount() != null && entity.getCurrency() != null
                        ? Money.of(entity.getFixedAmount(), Currency.getInstance(entity.getCurrency()))
                        : null,
                entity.getBase() != null ? DeductionBase.valueOf(entity.getBase()) : null,
                new DateRange(entity.getValidFrom(), entity.getValidTo())
        );
    }

    private DeductionJpaEntity toEntity(Deduction deduction) {
        DeductionJpaEntity entity = new DeductionJpaEntity();
        entity.setId(deduction.getId());
        entity.setContractId(deduction.getContractId());
        entity.setType(deduction.getType());
        entity.setDescription(deduction.getDescription());
        entity.setPercentage(deduction.getPercentage() != null ? deduction.getPercentage().value() : null);

        if (deduction.getFixedAmount() != null) {
            entity.setFixedAmount(deduction.getFixedAmount().amount());
            entity.setCurrency(deduction.getFixedAmount().currency().getCurrencyCode());
        } else {
            entity.setFixedAmount(null);
            entity.setCurrency(null);
        }

        entity.setBase(deduction.getBase() != null ? deduction.getBase().name() : null);
        entity.setValidFrom(deduction.getValidPeriod().start());
        entity.setValidTo(deduction.getValidPeriod().end());
        return entity;
    }
}
