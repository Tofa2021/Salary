package com.example.backend.timesheet.application.service;

import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.payroll.domain.shared.model.SurchargeHourType;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import com.example.backend.timesheet.api.dto.*;
import com.example.backend.timesheet.domain.exception.InvalidTimeSheetPeriodException;
import com.example.backend.timesheet.domain.exception.TimeSheetAlreadyApprovedException;
import com.example.backend.timesheet.domain.exception.TimeSheetNotFoundException;
import com.example.backend.timesheet.domain.model.*;
import com.example.backend.timesheet.domain.port.TimeSheetRepository;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RequiredArgsConstructor
public class TimeSheetService {
    private final TimeSheetRepository timeSheetRepository;
    private final EmploymentContractLookup employmentContractLookup;
    private final Clock clock;

    public TimeSheetResult create(CreateTimeSheetCommand command) {
        EmploymentContractResult contract = employmentContractLookup.findById(command.contractId())
                .orElseThrow(() -> new IllegalArgumentException("Contract not found: " + command.contractId()));

        if (contract.endDate() != null && contract.endDate().isBefore(command.periodStart())) {
            throw new InvalidTimeSheetPeriodException("Contract is already terminated before timesheet period");
        }
        if (contract.startDate().isAfter(command.periodEnd())) {
            throw new InvalidTimeSheetPeriodException("Contract starts after timesheet period");
        }

        if (timeSheetRepository.existsOverlapping(command.contractId(), command.periodStart(), command.periodEnd())) {
            throw new IllegalStateException(
                    "Timesheet already exists for contract " + command.contractId() + " in this period");
        }

        TimeSheet timeSheet = TimeSheet.create(
                command.contractId(),
                command.periodStart(),
                command.periodEnd()
        );
        return toResult(timeSheetRepository.save(timeSheet));
    }

    public TimeSheetResult addEntry(Long timeSheetId, TimeSheetEntryCommand command) {
        TimeSheet timeSheet = findById(timeSheetId);
        EmploymentContractResult contract = employmentContractLookup.findById(timeSheet.getContractId())
                .orElseThrow(() -> new IllegalArgumentException("Contract not found with id = " + timeSheet.getContractId()));

        if (command.date().isBefore(contract.startDate())
                || (contract.endDate() != null && command.date().isAfter(contract.endDate()))) {
            throw new IllegalArgumentException("Entry date " + command.date() + " is outside contract active period");
        }

        TimeSheetEntry entry = TimeSheetEntry.create(
                command.date(),
                TimeSheetEntryType.from(command.type()),
                WorkHours.of(command.totalWorkedHours()),
                parseSurchargeHours(command.surchargeHours())
        );
        timeSheet.addEntry(entry);
        return toResult(timeSheetRepository.save(timeSheet));
    }

    public TimeSheetResult updateEntry(Long timeSheetId, Long entryId, TimeSheetEntryCommand command) {
        TimeSheet timeSheet = findById(timeSheetId);
        WorkHours newTotalWorkedHours = command.totalWorkedHours() != null ? WorkHours.of(command.totalWorkedHours()) : null;
        TimeSheetEntryType newType = command.type() != null ? TimeSheetEntryType.from(command.type()) : null;
        Map<SurchargeHourType, BigDecimal> newSurchargeHours = command.surchargeHours() != null ? parseSurchargeHours(command.surchargeHours()) : null;
        timeSheet.updateEntry(entryId, newTotalWorkedHours, newSurchargeHours, newType);
        return toResult(timeSheetRepository.save(timeSheet));
    }

    public TimeSheetResult removeEntry(Long timeSheetId, Long entryId) {
        TimeSheet timeSheet = findById(timeSheetId);
        timeSheet.removeEntry(entryId);
        return toResult(timeSheetRepository.save(timeSheet));
    }

    public TimeSheetResult submit(Long timeSheetId) {
        TimeSheet timeSheet = findById(timeSheetId);
        timeSheet.submit();
        return toResult(timeSheetRepository.save(timeSheet));
    }

    public TimeSheetResult approve(Long timeSheetId, Long approvedBy) {
        TimeSheet timeSheet = findById(timeSheetId);
        EmploymentContractResult contract = employmentContractLookup.findById(timeSheet.getContractId())
                .orElseThrow(() -> new IllegalArgumentException("Contract not found: " + timeSheet.getContractId()));

        if (Objects.equals(approvedBy, contract.employeeId())) {
            throw new IllegalArgumentException("Employee cannot approve own timesheet");
        }

        timeSheet.approve(approvedBy, LocalDateTime.now(clock));
        return toResult(timeSheetRepository.save(timeSheet));
    }

    public TimeSheetResult reject(Long timeSheetId) {
        TimeSheet timeSheet = findById(timeSheetId);
        timeSheet.reject();
        return toResult(timeSheetRepository.save(timeSheet));
    }

    public TimeSheetResult reopen(Long timeSheetId) {
        TimeSheet timeSheet = findById(timeSheetId);
        timeSheet.reopen();
        return toResult(timeSheetRepository.save(timeSheet));
    }

    public void delete(Long timeSheetId) {
        TimeSheet timeSheet = findById(timeSheetId);
        if (timeSheet.getStatus() == TimeSheetStatus.APPROVED) {
            throw new TimeSheetAlreadyApprovedException(timeSheetId);
        }
        timeSheetRepository.delete(timeSheet);
    }

    public TimeSheetResult getById(Long id) {
        return toResult(findById(id));
    }

    public Optional<TimeSheetResult> findByIdOptional(Long id) {
        return timeSheetRepository.findById(id).map(this::toResult);
    }

    public PageResult<TimeSheetResult> getByContract(Long contractId, PageRequest pageRequest) {
        return timeSheetRepository.findByContractId(contractId, pageRequest).map(this::toResult);
    }

    public PageResult<TimeSheetResult> getByEmployee(Long employeeId, PageRequest pageRequest) {
        return timeSheetRepository.findByEmployeeId(employeeId, pageRequest).map(this::toResult);
    }

    public PageResult<TimeSheetResult> getByPeriod(LocalDate start, LocalDate end, PageRequest pageRequest) {
        return timeSheetRepository.findByPeriod(start, end, pageRequest).map(this::toResult);
    }

    public Optional<TimeSheetSummaryResult> findHoursSummaryOptional(Long contractId, LocalDate start, LocalDate end) {
        return timeSheetRepository.findByContractIdAndPeriod(contractId, start, end)
                .filter(ts -> ts.getStatus() == TimeSheetStatus.APPROVED)
                .map(this::toHoursSummary);
    }

    public List<TimeSheetSummaryResult> findHoursSummaries(LocalDate start, LocalDate end) {
        return timeSheetRepository.findAllByPeriod(start, end).stream()
                .filter(ts -> ts.getStatus() == TimeSheetStatus.APPROVED)
                .map(this::toHoursSummary)
                .toList();
    }

    private TimeSheet findById(Long id) {
        return timeSheetRepository.findById(id)
                .orElseThrow(() -> new TimeSheetNotFoundException(id));
    }

    private TimeSheetResult toResult(TimeSheet timeSheet) {
        return new TimeSheetResult(
                timeSheet.getId(),
                timeSheet.getContractId(),
                timeSheet.getPeriodStart(),
                timeSheet.getPeriodEnd(),
                timeSheet.getStatus(),
                timeSheet.getEntries().stream().map(this::toResult).toList(),
                timeSheet.totalHours(),
                parseToSurchargeHoursResult(timeSheet.totalSurchargeHours()),
                timeSheet.getApprovedAt(),
                timeSheet.getApprovedBy()
        );
    }

    private TimeSheetEntryResult toResult(TimeSheetEntry entry) {
        return new TimeSheetEntryResult(
                entry.getId(),
                entry.getDate(),
                entry.getTotalWorkedHours().value(),
                parseToSurchargeHoursResult(entry.getSurchargeHours()),
                entry.getType().name()
        );
    }

    private TimeSheetSummaryResult toHoursSummary(TimeSheet timeSheet) {
        return new TimeSheetSummaryResult(
                timeSheet.getContractId(),
                timeSheet.getPeriodStart(),
                timeSheet.getPeriodEnd(),
                timeSheet.totalHours(),
                parseToSurchargeHoursResult(timeSheet.summarySurchargeHours())
        );
    }

    private Map<SurchargeHourType, BigDecimal> parseSurchargeHours(Map<String, BigDecimal> raw) {
        if (raw == null) {
            return null;
        }
        if (raw.isEmpty()) {
            return Map.of();
        }
        Map<SurchargeHourType, BigDecimal> result = new LinkedHashMap<>();
        for (Map.Entry<String, BigDecimal> entry : raw.entrySet()) {
            if (entry.getKey() == null || entry.getKey().isBlank()) {
                throw new IllegalArgumentException("surchargeHours key is required");
            }
            if (entry.getValue() == null) {
                throw new IllegalArgumentException("surchargeHours value is required for " + entry.getKey());
            }
            SurchargeHourType surchargeHourType = SurchargeHourType.valueOf(entry.getKey().trim().toUpperCase());
            if (result.containsKey(surchargeHourType)) {
                throw new IllegalArgumentException("Duplicate surchargeHourType: " + surchargeHourType);
            }
            result.put(surchargeHourType, entry.getValue());
        }
        return result;
    }

    private Map<String, BigDecimal> parseToSurchargeHoursResult(Map<SurchargeHourType, BigDecimal> surchargeHours) {
        return surchargeHours.entrySet().stream()
                .collect(Collectors.toMap(e -> e.getKey().name(), Map.Entry::getValue));
    }
}
