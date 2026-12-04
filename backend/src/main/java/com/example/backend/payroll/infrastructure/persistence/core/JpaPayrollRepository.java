package com.example.backend.payroll.infrastructure.persistence.core;

import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollLine;
import com.example.backend.payroll.domain.core.model.PayrollLineType;
import com.example.backend.payroll.domain.core.port.PayrollRepository;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Period;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Currency;
import java.util.List;
import java.util.Optional;

@Repository
@RequiredArgsConstructor
class JpaPayrollRepository implements PayrollRepository {
    private final SpringDataPayrollRepository springDataPayrollRepository;

    @Override
    public Optional<Payroll> findById(Long id) {
        return springDataPayrollRepository.findById(id).map(this::toDomain);
    }

    @Override
    public Payroll save(Payroll payroll) {
        PayrollJpaEntity saved = springDataPayrollRepository.save(toEntity(payroll));
        return toDomain(saved);
    }

    @Override
    public void delete(Payroll payroll) {
        if (payroll != null && payroll.getId() != null) {
            springDataPayrollRepository.deleteById(payroll.getId());
        }
    }

    @Override
    public Optional<Payroll> findByEmployeeIdAndPeriod(Long employeeId, Period period) {
        return springDataPayrollRepository.findByEmployeeIdAndPeriodYearAndPeriodMonth(
                employeeId, period.year(), period.month()).map(this::toDomain);
    }

    @Override
    public Optional<Payroll> findByContractIdAndPeriod(Long contractId, Period period) {
        return springDataPayrollRepository.findByContractIdAndPeriodYearAndPeriodMonth(
                contractId, period.year(), period.month()).map(this::toDomain);
    }

    @Override
    public List<Payroll> findByPeriod(Period period) {
        return springDataPayrollRepository.findByPeriodYearAndPeriodMonth(period.year(), period.month())
                .stream().map(this::toDomain).toList();
    }

    @Override
    public List<Payroll> findAllBetween(Period from, Period to) {
        int fromIndex = from.year() * 12 + from.month();
        int toIndex = to.year() * 12 + to.month();
        return springDataPayrollRepository.findAllBetween(fromIndex, toIndex)
                .stream().map(this::toDomain).toList();
    }

    private Payroll toDomain(PayrollJpaEntity entity) {
        Currency currency = Currency.getInstance(entity.getCurrency());
        LocalDate start = LocalDate.of(entity.getPeriodYear(), entity.getPeriodMonth(), 1);
        DateRange period = new DateRange(start, start.withDayOfMonth(start.lengthOfMonth()));

        List<PayrollLine> lines = entity.getLines().stream()
                .map(this::toLineDomain)
                .toList();

        return Payroll.rehydrate(
                entity.getId(),
                entity.getContractId(),
                entity.getEmployeeId(),
                period,
                currency,
                entity.getStatus(),
                lines,
                entity.getCalculatedAt(),
                entity.getApprovedAt(),
                entity.getApprovedBy(),
                entity.getPaidAt()
        );
    }

    private PayrollJpaEntity toEntity(Payroll payroll) {
        PayrollJpaEntity entity = new PayrollJpaEntity();
        entity.setId(payroll.getId());
        entity.setContractId(payroll.getContractId());
        entity.setEmployeeId(payroll.getEmployeeId());
        entity.setPeriodYear(payroll.getPeriod().start().getYear());
        entity.setPeriodMonth(payroll.getPeriod().start().getMonthValue());
        entity.setCurrency(payroll.getCurrency().getCurrencyCode());
        entity.setStatus(payroll.getStatus());
        entity.setGrossAmount(payroll.getGross().amount());
        entity.setWithholdingsAmount(payroll.getWithholdings().amount());
        entity.setNetAmount(payroll.getNet().amount());
        entity.setEmployerCostAmount(payroll.getEmployerCost().amount());
        entity.setCalculatedAt(payroll.getCalculatedAt());
        entity.setApprovedAt(payroll.getApprovedAt());
        entity.setApprovedBy(payroll.getApprovedBy());
        entity.setPaidAt(payroll.getPaidAt());

        entity.getLines().clear();
        for (PayrollLine line : payroll.getLines()) {
            entity.getLines().add(toLineEntity(line, entity));
        }
        return entity;
    }

    private PayrollLine toLineDomain(PayrollLineJpaEntity entity) {
        return new PayrollLine(
                PayrollLineType.valueOf(entity.getLineType()),
                entity.getCode(),
                entity.getDescription(),
                Money.of(entity.getAmount(), Currency.getInstance(entity.getCurrency()))
        );
    }

    private PayrollLineJpaEntity toLineEntity(PayrollLine line, PayrollJpaEntity payroll) {
        PayrollLineJpaEntity entity = new PayrollLineJpaEntity();
        entity.setPayroll(payroll);
        entity.setLineType(line.type().name());
        entity.setCode(line.code());
        entity.setDescription(line.description());
        entity.setAmount(line.amount().amount());
        entity.setCurrency(line.amount().currency().getCurrencyCode());
        return entity;
    }
}
