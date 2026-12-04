package com.example.backend.service.timesheet;

import com.example.backend.timesheet.api.dto.TimeSheetEntryCommand;
import com.example.backend.timesheet.api.dto.TimeSheetResult;
import com.example.backend.timesheet.domain.exception.InvalidTimeSheetStatusException;
import com.example.backend.timesheet.domain.exception.TimeSheetAlreadyApprovedException;
import com.example.backend.timesheet.domain.exception.TimeSheetEntryNotFoundException;
import com.example.backend.timesheet.domain.exception.TimeSheetNotFoundException;
import com.example.backend.timesheet.domain.exception.hours.InvalidWorkHoursException;
import com.example.backend.timesheet.domain.model.TimeSheet;
import com.example.backend.timesheet.domain.model.TimeSheetEntry;
import com.example.backend.timesheet.domain.model.TimeSheetEntryType;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TimeSheetServiceUpdateEntryTest extends DeductionBaseTimeSheetServiceTest {
    private static final LocalDate START = LocalDate.of(2026, 1, 1);
    private static final LocalDate END = LocalDate.of(2026, 1, 31);

    @Test
    void updateEntry_HoursAndSurcharge_UpdatesBoth() {
        TimeSheetEntry existing = entry(10L, LocalDate.of(2026, 1, 15), 8, TimeSheetEntryType.WORK);
        TimeSheet timeSheet = timeSheet(1L, START, END, List.of(existing));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        var command = new TimeSheetEntryCommand(
                null,
                BigDecimal.valueOf(10),
                Map.of("OVERTIME", BigDecimal.valueOf(2)),
                TimeSheetEntryType.WORK.name()
        );
        TimeSheetResult result = timeSheetService.updateEntry(1L, 10L, command);

        assertThat(result.entries()).hasSize(1);
        assertThat(result.entries().getFirst().totalWorkedHours()).isEqualByComparingTo("10");
        assertThat(result.entries().getFirst().surchargeHours()).containsEntry("OVERTIME", BigDecimal.valueOf(2));
        assertThat(result.entries().getFirst().type()).isEqualTo(TimeSheetEntryType.WORK.name());
        verify(timeSheetRepository).save(timeSheet);
    }

    @Test
    void updateEntry_NullFields_KeepsExistingValues() {
        TimeSheetEntry existing = entry(10L, LocalDate.of(2026, 1, 15), 8, TimeSheetEntryType.WORK);
        TimeSheet timeSheet = timeSheet(1L, START, END, List.of(existing));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        var command = new TimeSheetEntryCommand(null, null, null, null);
        TimeSheetResult result = timeSheetService.updateEntry(1L, 10L, command);

        assertThat(result.entries().getFirst().totalWorkedHours()).isEqualByComparingTo("8");
        assertThat(result.entries().getFirst().type()).isEqualTo(TimeSheetEntryType.WORK.name());
        verify(timeSheetRepository).save(timeSheet);
    }

    @Test
    void updateEntry_DayHoursExceeded_Throws() {
        TimeSheetEntry existing = entry(10L, LocalDate.of(2026, 1, 15), 8, TimeSheetEntryType.WORK);
        TimeSheet timeSheet = timeSheet(1L, START, END, List.of(existing));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        var command = new TimeSheetEntryCommand(null, BigDecimal.valueOf(25), null, null);

        assertThatThrownBy(() -> timeSheetService.updateEntry(1L, 10L, command))
                .isInstanceOf(InvalidWorkHoursException.class);

        verify(timeSheetRepository, never()).save(any());
    }

    @Test
    void updateEntry_EntryNotFound_Throws() {
        TimeSheet timeSheet = timeSheet(1L, START, END);
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        var command = new TimeSheetEntryCommand(null, BigDecimal.valueOf(4), null, null);

        assertThatThrownBy(() -> timeSheetService.updateEntry(1L, 999L, command))
                .isInstanceOf(TimeSheetEntryNotFoundException.class);

        verify(timeSheetRepository, never()).save(any());
    }

    @Test
    void updateEntry_ApprovedTimeSheet_Throws() {
        TimeSheetEntry existing = entry(10L, LocalDate.of(2026, 1, 15), 8, TimeSheetEntryType.WORK);
        TimeSheet timeSheet = approved(1L, START, END, 99L, List.of(existing));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        assertThatThrownBy(() -> timeSheetService.updateEntry(1L, 10L,
                new TimeSheetEntryCommand(null, BigDecimal.valueOf(4), null, null)))
                .isInstanceOf(TimeSheetAlreadyApprovedException.class);

        verify(timeSheetRepository, never()).save(any());
    }

    @Test
    void updateEntry_SubmittedTimeSheet_Throws() {
        TimeSheetEntry existing = entry(10L, LocalDate.of(2026, 1, 15), 8, TimeSheetEntryType.WORK);
        TimeSheet timeSheet = submitted(1L, START, END, List.of(existing));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        assertThatThrownBy(() -> timeSheetService.updateEntry(1L, 10L,
                new TimeSheetEntryCommand(null, BigDecimal.valueOf(4), null, null)))
                .isInstanceOf(InvalidTimeSheetStatusException.class);

        verify(timeSheetRepository, never()).save(any());
    }

    @Test
    void updateEntry_TimeSheetNotFound_Throws() {
        when(timeSheetRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> timeSheetService.updateEntry(99L, 10L,
                new TimeSheetEntryCommand(null, BigDecimal.valueOf(4), null, null)))
                .isInstanceOf(TimeSheetNotFoundException.class);

        verify(timeSheetRepository, never()).save(any());
    }
}
