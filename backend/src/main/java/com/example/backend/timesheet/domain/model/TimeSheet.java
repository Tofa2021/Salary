package com.example.backend.timesheet.domain.model;

import com.example.backend.payroll.domain.shared.model.SurchargeHourType;
import com.example.backend.timesheet.domain.exception.*;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@Getter
public class TimeSheet {
    private static final BigDecimal OVERTIME_DAILY_THRESHOLD = BigDecimal.valueOf(2);
    private Long id;
    private Long contractId;
    private LocalDate periodStart;
    private LocalDate periodEnd;
    private TimeSheetStatus status;
    private List<TimeSheetEntry> entries;
    private LocalDateTime approvedAt;
    private Long approvedBy;

    public static TimeSheet create(Long contractId, LocalDate periodStart, LocalDate periodEnd) {
        if (contractId == null) {
            throw new IllegalArgumentException("contractId is required");
        }
        if (periodStart == null || periodEnd == null) {
            throw new IllegalArgumentException("period is required");
        }
        if (periodEnd.isBefore(periodStart)) {
            throw new InvalidTimeSheetPeriodException(periodStart, periodEnd);
        }

        TimeSheet timeSheet = new TimeSheet();
        timeSheet.contractId = contractId;
        timeSheet.periodStart = periodStart;
        timeSheet.periodEnd = periodEnd;
        timeSheet.status = TimeSheetStatus.DRAFT;
        timeSheet.entries = new ArrayList<>();
        timeSheet.approvedAt = null;
        timeSheet.approvedBy = null;
        return timeSheet;
    }

    public static TimeSheet rehydrate(
            Long id,
            Long contractId,
            LocalDate periodStart,
            LocalDate periodEnd,
            TimeSheetStatus status,
            List<TimeSheetEntry> entries,
            LocalDateTime approvedAt,
            Long approvedBy
    ) {
        TimeSheet timeSheet = new TimeSheet();
        timeSheet.id = id;
        timeSheet.contractId = contractId;
        timeSheet.periodStart = periodStart;
        timeSheet.periodEnd = periodEnd;
        timeSheet.status = status;
        timeSheet.entries = new ArrayList<>(entries != null ? entries : List.of());
        timeSheet.approvedAt = approvedAt;
        timeSheet.approvedBy = approvedBy;
        return timeSheet;
    }

    public void addEntry(TimeSheetEntry entry) {
        ensureEditable();
        if (entry == null) {
            throw new IllegalArgumentException("entry is required");
        }
        if (entry.getDate().isBefore(periodStart) || entry.getDate().isAfter(periodEnd)) {
            throw new EntryOutsidePeriodException(entry.getDate(), periodStart, periodEnd);
        }

        validateEntryRules(entry.getDate(), entry.getType(), entry.getTotalWorkedHours(), null);
        entries.add(entry);
    }

    public void updateEntry(
            Long entryId,
            WorkHours newTotalWorkedHours,
            Map<SurchargeHourType, BigDecimal> newSurchargeHours,
            TimeSheetEntryType newType
    ) {
        ensureEditable();
        if (entryId == null) {
            throw new IllegalArgumentException("entryId is required");
        }

        TimeSheetEntry target = entries.stream()
                .filter(e -> Objects.equals(e.getId(), entryId))
                .findFirst()
                .orElseThrow(() -> new TimeSheetEntryNotFoundException(entryId));

        TimeSheetEntryType effectiveType = newType != null ? newType : target.getType();
        WorkHours effectiveHours = newTotalWorkedHours != null
                ? newTotalWorkedHours
                : (effectiveType.isAbsence() ? WorkHours.of(BigDecimal.ZERO) : target.getTotalWorkedHours());
        Map<SurchargeHourType, BigDecimal> effectiveSurchargeHours = newSurchargeHours != null
                ? newSurchargeHours
                : (effectiveType.isAbsence() ? Map.of() : target.getSurchargeHours());

        validateEntryRules(target.getDate(), effectiveType, effectiveHours, entryId);

        if (newType != null || newTotalWorkedHours != null || newSurchargeHours != null) {
            target.changeTypeAndHours(effectiveType, effectiveHours, effectiveSurchargeHours);
        }
    }

    public void removeEntry(Long entryId) {
        ensureEditable();
        boolean removed = entries.removeIf(e -> Objects.equals(e.getId(), entryId));
        if (!removed) {
            throw new TimeSheetEntryNotFoundException(entryId);
        }
    }

    public void submit() {
        if (status != TimeSheetStatus.DRAFT) {
            throw new InvalidTimeSheetStatusException(id, status, TimeSheetStatus.SUBMITTED);
        }
        if (entries.isEmpty()) {
            throw new EmptyTimeSheetException(id);
        }
        this.status = TimeSheetStatus.SUBMITTED;
    }

    public void approve(Long approvedBy, LocalDateTime approvedAt) {
        if (status != TimeSheetStatus.SUBMITTED) {
            throw new InvalidTimeSheetStatusException(id, status, TimeSheetStatus.APPROVED);
        }
        if (approvedBy == null) {
            throw new IllegalArgumentException("approvedBy is required");
        }
        if (approvedAt == null) {
            throw new IllegalArgumentException("approvedAt is required");
        }
        this.status = TimeSheetStatus.APPROVED;
        this.approvedBy = approvedBy;
        this.approvedAt = approvedAt;
    }

    public void reject() {
        if (status != TimeSheetStatus.SUBMITTED) {
            throw new InvalidTimeSheetStatusException(id, status, TimeSheetStatus.REJECTED);
        }
        this.status = TimeSheetStatus.REJECTED;
        this.approvedAt = null;
        this.approvedBy = null;
    }

    public void reopen() {
        if (status != TimeSheetStatus.REJECTED && status != TimeSheetStatus.SUBMITTED) {
            throw new InvalidTimeSheetStatusException(id, status, TimeSheetStatus.DRAFT);
        }
        this.status = TimeSheetStatus.DRAFT;
        this.approvedAt = null;
        this.approvedBy = null;
    }

    public BigDecimal totalHours() {
        return entries.stream()
                .map(e -> e.getTotalWorkedHours().value())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal totalHoursByType(TimeSheetEntryType type) {
        return entries.stream()
                .filter(e -> e.getType() == type)
                .map(e -> e.getTotalWorkedHours().value())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal totalSpecialHours(SurchargeHourType surchargeHourType) {
        if (surchargeHourType == null) {
            throw new IllegalArgumentException("hourType is required");
        }
        return entries.stream()
                .map(e -> e.getSurchargeHours().getOrDefault(surchargeHourType, BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public Map<SurchargeHourType, BigDecimal> totalSurchargeHours() {
        Map<SurchargeHourType, BigDecimal> result = new EnumMap<>(SurchargeHourType.class);

        for (TimeSheetEntry timeSheetEntry : entries) {
            Map<SurchargeHourType, BigDecimal> current = timeSheetEntry.getSurchargeHours();
            if (current == null || current.isEmpty()) {
                continue;
            }
            for (Map.Entry<SurchargeHourType, BigDecimal> entry : current.entrySet()) {
                result.merge(entry.getKey(), entry.getValue(), BigDecimal::add);
            }
        }

        return Collections.unmodifiableMap(result);
    }

    public List<TimeSheetEntry> getEntries() {
        return Collections.unmodifiableList(entries);
    }

    public void ensureEditable() {
        if (status == TimeSheetStatus.APPROVED) {
            throw new TimeSheetAlreadyApprovedException(id);
        }
        if (status != TimeSheetStatus.DRAFT) {
            throw new InvalidTimeSheetStatusException(id, status, TimeSheetStatus.DRAFT);
        }
    }

    private void validateEntryRules(
            LocalDate date,
            TimeSheetEntryType type,
            WorkHours hours,
            Long excludeEntryId
    ) {
        if (hours == null || hours.value().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("hours must be >= 0");
        }
        if (type.isWorking() && hours.value().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("hours must be > 0 for working entry");
        }
        if (type.isAbsence() && hours.value().compareTo(BigDecimal.ZERO) != 0) {
            throw new IllegalArgumentException("hours must be 0 for absence entry");
        }

        List<TimeSheetEntry> otherEntriesOnDate = entries.stream()
                .filter(e -> e.getDate().equals(date))
                .filter(e -> excludeEntryId == null || !Objects.equals(e.getId(), excludeEntryId))
                .toList();

        if (!otherEntriesOnDate.isEmpty()) {
            throw new TimeSheetEntryAlreadyExists(date);
        }

        if (hours.value().compareTo(BigDecimal.valueOf(24)) > 0) {
            throw new DayHoursExceededException(date, hours.value());
        }
    }

    public Map<SurchargeHourType, BigDecimal> summarySurchargeHours() {
        Map<SurchargeHourType, BigDecimal> result = new EnumMap<>(SurchargeHourType.class);

        for (TimeSheetEntry entry : entries) {
            Map<SurchargeHourType, BigDecimal> current = entry.getSurchargeHours();
            if (current == null || current.isEmpty()) {
                continue;
            }

            for (Map.Entry<SurchargeHourType, BigDecimal> item : current.entrySet()) {
                SurchargeHourType type = item.getKey();
                BigDecimal hours = item.getValue();
                if (hours == null || hours.signum() <= 0) {
                    continue;
                }

                if (type == SurchargeHourType.OVERTIME) {
                    BigDecimal firstTwo = hours.min(OVERTIME_DAILY_THRESHOLD);
                    BigDecimal subsequent = hours.subtract(firstTwo).max(BigDecimal.ZERO);

                    if (firstTwo.signum() > 0) {
                        result.merge(SurchargeHourType.OVERTIME_FIRST_TWO, firstTwo, BigDecimal::add);
                    }
                    if (subsequent.signum() > 0) {
                        result.merge(SurchargeHourType.OVERTIME_SUBSEQUENT, subsequent, BigDecimal::add);
                    }
                } else {
                    result.merge(type, hours, BigDecimal::add);
                }
            }
        }

        return Collections.unmodifiableMap(result);
    }
}
