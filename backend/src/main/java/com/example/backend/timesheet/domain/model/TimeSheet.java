package com.example.backend.timesheet.domain.model;

import com.example.backend.timesheet.domain.exception.*;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Objects;

@Getter
public class TimeSheet {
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

        validateEntryRules(entry.getDate(), entry.getType(), entry.getHours(), null);
        entries.add(entry);
    }

    public void updateEntry(Long entryId, WorkHours newHours, TimeSheetEntryType newType) {
        ensureEditable();
        if (entryId == null) {
            throw new IllegalArgumentException("entryId is required");
        }

        TimeSheetEntry target = entries.stream()
                .filter(e -> Objects.equals(e.getId(), entryId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("TimeSheetEntry not found: " + entryId));

        WorkHours effectiveHours = newHours != null ? newHours : target.getHours();
        TimeSheetEntryType effectiveType = newType != null ? newType : target.getType();

        validateEntryRules(target.getDate(), effectiveType, effectiveHours, entryId);

        if (newHours != null) {
            target.changeHours(newHours);
        }
        if (newType != null) {
            target.changeType(newType);
        }
    }

    public void removeEntry(Long entryId) {
        ensureEditable();
        boolean removed = entries.removeIf(e -> e.getId() != null && e.getId().equals(entryId));
        if (!removed) {
            throw new IllegalArgumentException("TimeSheetEntry not found: " + entryId);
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
                .map(e -> e.getHours().value())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal totalHoursByType(TimeSheetEntryType type) {
        return entries.stream()
                .filter(e -> e.getType() == type)
                .map(e -> e.getHours().value())
                .reduce(BigDecimal.ZERO, BigDecimal::add);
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
        if (hours == null || hours.value().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("hours must be > 0");
        }

        List<TimeSheetEntry> otherEntriesOnDate = entries.stream()
                .filter(e -> e.getDate().equals(date))
                .filter(e -> excludeEntryId == null || !Objects.equals(e.getId(), excludeEntryId))
                .toList();

        boolean sameTypeExists = otherEntriesOnDate.stream()
                .anyMatch(e -> e.getType() == type);
        if (sameTypeExists) {
            throw new IllegalArgumentException(
                    "Entry of type " + type + " already exists on " + date);
        }

        boolean conflictingKindExists = otherEntriesOnDate.stream()
                .anyMatch(e -> e.getType().isAbsence() != type.isAbsence());
        if (conflictingKindExists) {
            throw new IllegalArgumentException(
                    "Cannot combine absence and working hours on " + date);
        }

        BigDecimal dayTotal = otherEntriesOnDate.stream()
                .map(e -> e.getHours().value())
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .add(hours.value());

        if (dayTotal.compareTo(BigDecimal.valueOf(24)) > 0) {
            throw new DayHoursExceededException(date, dayTotal);
        }
    }
}
