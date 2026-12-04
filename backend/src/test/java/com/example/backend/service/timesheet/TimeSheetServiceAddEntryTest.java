package com.example.backend.service.timesheet;

import com.example.backend.timesheet.api.dto.TimeSheetResult;
import com.example.backend.timesheet.domain.exception.EntryOutsidePeriodException;
import com.example.backend.timesheet.domain.exception.hours.InvalidWorkHoursException;
import com.example.backend.timesheet.domain.model.TimeSheet;
import com.example.backend.timesheet.domain.model.TimeSheetEntryType;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TimeSheetServiceAddEntryTest extends DeductionBaseTimeSheetServiceTest {
    private static final LocalDate START = LocalDate.of(2026, 1, 1);
    private static final LocalDate END = LocalDate.of(2026, 1, 31);

    @Test
    void addEntry_Valid_AddsEntry() {
        TimeSheet timeSheet = timeSheet(1L, START, END);
        when(employmentContractLookup.findById(1L))
                .thenReturn(Optional.of(contractResult(LocalDate.of(2024, 1, 1), LocalDate.of(2030, 1, 1))));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        TimeSheetResult result = timeSheetService.addEntry(1L,
                addEntryCommand(LocalDate.of(2026, 1, 15), 8, Map.of("OVERTIME", BigDecimal.valueOf(2)), TimeSheetEntryType.WORK));

        assertThat(result.entries()).hasSize(1);
        assertThat(result.entries().getFirst().totalWorkedHours()).isEqualByComparingTo("8");
        assertThat(result.entries().getFirst().surchargeHours()).containsEntry("OVERTIME", BigDecimal.valueOf(2));
        verify(timeSheetRepository).save(any());
    }

    @Test
    void addEntry_OutsidePeriod_Throws() {
        TimeSheet timeSheet = timeSheet(1L, START, END);
        when(employmentContractLookup.findById(1L))
                .thenReturn(Optional.of(contractResult(LocalDate.of(2024, 1, 1), LocalDate.of(2030, 1, 1))));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        assertThatThrownBy(() -> timeSheetService.addEntry(1L,
                addEntryCommand(LocalDate.of(2026, 2, 1), 8, TimeSheetEntryType.WORK)))
                .isInstanceOf(EntryOutsidePeriodException.class);

        verify(timeSheetRepository, never()).save(any());
    }

    @Test
    void addEntry_DayHoursExceeded_Throws() {
        TimeSheet timeSheet = timeSheet(1L, START, END);
        when(employmentContractLookup.findById(1L))
                .thenReturn(Optional.of(contractResult(LocalDate.of(2024, 1, 1), LocalDate.of(2030, 1, 1))));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        assertThatThrownBy(() -> timeSheetService.addEntry(1L,
                addEntryCommand(LocalDate.of(2026, 1, 15), 25, TimeSheetEntryType.WORK)))
                .isInstanceOf(InvalidWorkHoursException.class);

        verify(timeSheetRepository, never()).save(any());
    }
}
