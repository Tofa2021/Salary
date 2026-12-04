package com.example.backend.timesheet.infrastructure.persistence.repository;

import com.example.backend.payroll.domain.shared.model.SurchargeHourType;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import com.example.backend.timesheet.domain.model.TimeSheet;
import com.example.backend.timesheet.domain.model.TimeSheetEntry;
import com.example.backend.timesheet.domain.model.WorkHours;
import com.example.backend.timesheet.domain.port.TimeSheetRepository;
import com.example.backend.timesheet.infrastructure.persistence.entity.TimeSheetEntryJpaEntity;
import com.example.backend.timesheet.infrastructure.persistence.entity.TimeSheetJpaEntity;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Repository
@RequiredArgsConstructor
public class JpaTimeSheetRepository implements TimeSheetRepository {
    private final SpringDataTimeSheetRepository springDataTimeSheetRepository;

    @Override
    public Optional<TimeSheet> findById(Long id) {
        return springDataTimeSheetRepository.findById(id).map(this::toDomain);
    }

    @Override
    public PageResult<TimeSheet> findByEmployeeId(Long employeeId, PageRequest request) {
        Page<TimeSheetJpaEntity> page = springDataTimeSheetRepository.findByEmployeeId(employeeId, toPageable(request));
        return toPageResult(page);
    }

    @Override
    public PageResult<TimeSheet> findByPeriod(LocalDate start, LocalDate end, PageRequest request) {
        Page<TimeSheetJpaEntity> page = springDataTimeSheetRepository
                .findByPeriodStartGreaterThanEqualAndPeriodEndLessThanEqual(start, end, toPageable(request));
        return toPageResult(page);
    }

    @Override
    public List<TimeSheet> findAllByPeriod(LocalDate start, LocalDate end) {
        return springDataTimeSheetRepository.findAllByPeriod(start, end).stream().map(this::toDomain).toList();
    }

    @Override
    public boolean existsOverlapping(Long contractId, LocalDate start, LocalDate end) {
        return springDataTimeSheetRepository.existsOverlapping(contractId, start, end);
    }

    @Override
    public PageResult<TimeSheet> findByContractId(Long contractId, PageRequest pageRequest) {
        return toPageResult(springDataTimeSheetRepository.findByContractId(contractId, toPageable(pageRequest)));
    }

    @Override
    public Optional<TimeSheet> findByContractIdAndPeriod(Long contractId, LocalDate start, LocalDate end) {
        return springDataTimeSheetRepository.findByContractIdAndPeriod(contractId, start, end).map(this::toDomain);
    }

    @Override
    public TimeSheet save(TimeSheet timesheet) {
        TimeSheetJpaEntity saved = springDataTimeSheetRepository.save(toEntity(timesheet));
        return toDomain(saved);
    }

    @Override
    public void delete(TimeSheet timesheet) {
        springDataTimeSheetRepository.deleteById(timesheet.getId());
    }

    private TimeSheet toDomain(TimeSheetJpaEntity entity) {
        List<TimeSheetEntry> entries = entity.getEntries().stream()
                .map(this::toDomainEntry).toList();
        return TimeSheet.rehydrate(
                entity.getId(),
                entity.getContractId(),
                entity.getPeriodStart(),
                entity.getPeriodEnd(),
                entity.getStatus(),
                entries,
                entity.getApprovedAt(),
                entity.getApprovedBy()
        );
    }

    private TimeSheetJpaEntity toEntity(TimeSheet timeSheet) {
        TimeSheetJpaEntity entity = new TimeSheetJpaEntity();
        entity.setId(timeSheet.getId());
        entity.setContractId(timeSheet.getContractId());
        entity.setPeriodStart(timeSheet.getPeriodStart());
        entity.setPeriodEnd(timeSheet.getPeriodEnd());
        entity.setStatus(timeSheet.getStatus());
        entity.setEntries(timeSheet.getEntries().stream()
                .map(entry -> toEntityEntry(entry, entity))
                .collect(Collectors.toCollection(ArrayList::new)));
        entity.setApprovedAt(timeSheet.getApprovedAt());
        entity.setApprovedBy(timeSheet.getApprovedBy());
        return entity;
    }

    private TimeSheetEntryJpaEntity toEntityEntry(TimeSheetEntry entry, TimeSheetJpaEntity timeSheetJpaEntity) {
        TimeSheetEntryJpaEntity entity = new TimeSheetEntryJpaEntity();
        entity.setId(entry.getId());
        entity.setDate(entry.getDate());
        entity.setTotalWorkedHours(entry.getTotalWorkedHours().value());
        entity.setTimeSheet(timeSheetJpaEntity);
        entity.setType(entry.getType());
        entity.setSurchargeHours(entry.getSurchargeHours() != null
                ? new LinkedHashMap<>(entry.getSurchargeHours())
                : new LinkedHashMap<>());
        return entity;
    }

    private TimeSheetEntry toDomainEntry(TimeSheetEntryJpaEntity entity) {
        Map<SurchargeHourType, BigDecimal> surcharge = entity.getSurchargeHours() != null
                ? new LinkedHashMap<>(entity.getSurchargeHours())
                : Map.of();
        return TimeSheetEntry.rehydrate(
                entity.getId(),
                entity.getDate(),
                WorkHours.of(entity.getTotalWorkedHours()),
                entity.getType(),
                surcharge
        );
    }

    private Pageable toPageable(PageRequest request) {
        return org.springframework.data.domain.PageRequest.of(request.page(), request.size());
    }

    private PageResult<TimeSheet> toPageResult(Page<TimeSheetJpaEntity> page) {
        return new PageResult<>(
                page.getContent().stream().map(this::toDomain).toList(),
                page.getNumber(),
                page.getSize(),
                page.getTotalElements()
        );
    }
}
