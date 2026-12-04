package com.example.backend.service.timesheet;

import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.payroll.domain.shared.model.SurchargeHourType;
import com.example.backend.timesheet.api.dto.CreateTimeSheetCommand;
import com.example.backend.timesheet.api.dto.TimeSheetEntryCommand;
import com.example.backend.timesheet.application.service.TimeSheetService;
import com.example.backend.timesheet.domain.model.*;
import com.example.backend.timesheet.domain.port.TimeSheetRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
abstract class DeductionBaseTimeSheetServiceTest {
    protected final Clock clock = Clock.fixed(
            LocalDateTime.of(2026, 1, 15, 12, 0)
                    .toInstant(ZoneOffset.UTC),
            ZoneOffset.UTC);

    @Mock
    protected TimeSheetRepository timeSheetRepository;

    @Mock
    protected EmploymentContractLookup employmentContractLookup;

    protected TimeSheetService timeSheetService;

    @BeforeEach
    void setUp() {
        timeSheetService = new TimeSheetService(timeSheetRepository, employmentContractLookup, clock);
        lenient().when(timeSheetRepository.save(any(TimeSheet.class)))
                .thenAnswer(inv -> inv.getArgument(0));
    }

    protected TimeSheet timeSheet(Long id, LocalDate start, LocalDate end) {
        return TimeSheet.rehydrate(
                id, 1L, start, end,
                TimeSheetStatus.DRAFT,
                new ArrayList<>(),
                null, null);
    }

    protected TimeSheet timeSheet(Long id, LocalDate start, LocalDate end, List<TimeSheetEntry> entries) {
        return TimeSheet.rehydrate(
                id,
                1L, start, end,
                TimeSheetStatus.DRAFT,
                new ArrayList<>(entries),
                null, null);
    }

    protected TimeSheet submitted(Long id, LocalDate start, LocalDate end) {
        return TimeSheet.rehydrate(
                id,
                1L,
                start,
                end,
                TimeSheetStatus.SUBMITTED,
                new ArrayList<>(),
                null,
                null
        );
    }

    protected TimeSheet submitted(Long id, LocalDate start, LocalDate end, List<TimeSheetEntry> entries) {
        return TimeSheet.rehydrate(
                id,
                1L,
                start,
                end,
                TimeSheetStatus.SUBMITTED,
                new ArrayList<>(entries),
                null,
                null
        );
    }

    protected TimeSheet approved(Long id, LocalDate start, LocalDate end, Long approvedBy) {
        return TimeSheet.rehydrate(
                id,
                1L,
                start,
                end,
                TimeSheetStatus.APPROVED,
                new ArrayList<>(),
                LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC),
                approvedBy
        );
    }

    protected TimeSheet approved(Long id, LocalDate start, LocalDate end, Long approvedBy, List<TimeSheetEntry> entries) {
        return TimeSheet.rehydrate(
                id,
                1L,
                start,
                end,
                TimeSheetStatus.APPROVED,
                new ArrayList<>(entries),
                LocalDateTime.ofInstant(clock.instant(), ZoneOffset.UTC),
                approvedBy
        );
    }

    protected TimeSheetEntry entry(Long id, LocalDate date, double hours, TimeSheetEntryType type) {
        return entry(id, date, hours, type, Map.of());
    }

    protected TimeSheetEntry entry(
            Long id,
            LocalDate date,
            double hours,
            TimeSheetEntryType type,
            Map<SurchargeHourType, BigDecimal> surchargeHours
    ) {
        return TimeSheetEntry.rehydrate(id, date, WorkHours.of(hours), type, surchargeHours);
    }

    protected CreateTimeSheetCommand createRequest(LocalDate start, LocalDate end, Long contractId) {
        return new CreateTimeSheetCommand(start, end, contractId);
    }

    protected TimeSheetEntryCommand addEntryCommand(LocalDate date, double hours, TimeSheetEntryType type) {
        return new TimeSheetEntryCommand(date, BigDecimal.valueOf(hours), Map.of(), type.name());
    }

    protected TimeSheetEntryCommand addEntryCommand(
            LocalDate date,
            double hours,
            Map<String, BigDecimal> surchargeHours,
            TimeSheetEntryType type
    ) {
        return new TimeSheetEntryCommand(date, BigDecimal.valueOf(hours), surchargeHours, type.name());
    }

    protected EmploymentContractResult contractResult(LocalDate start, LocalDate end) {
        return new EmploymentContractResult(
                1L,
                1L,
                1L,
                1L,
                null,
                start,
                end,
                null,
                null,
                null,
                null,
                null,
                0,
                false,
                false
        );
    }
}
