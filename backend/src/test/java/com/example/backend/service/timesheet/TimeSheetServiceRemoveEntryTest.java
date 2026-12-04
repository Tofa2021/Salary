package com.example.backend.service.timesheet;

import com.example.backend.timesheet.api.dto.TimeSheetResult;
import com.example.backend.timesheet.domain.exception.InvalidTimeSheetStatusException;
import com.example.backend.timesheet.domain.exception.TimeSheetAlreadyApprovedException;
import com.example.backend.timesheet.domain.exception.TimeSheetEntryNotFoundException;
import com.example.backend.timesheet.domain.exception.TimeSheetNotFoundException;
import com.example.backend.timesheet.domain.model.TimeSheet;
import com.example.backend.timesheet.domain.model.TimeSheetEntry;
import com.example.backend.timesheet.domain.model.TimeSheetEntryType;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class TimeSheetServiceRemoveEntryTest extends DeductionBaseTimeSheetServiceTest {
    private static final LocalDate START = LocalDate.of(2026, 1, 1);
    private static final LocalDate END = LocalDate.of(2026, 1, 31);

    @Test
    void removeEntry_Existing_RemovesAndSaves() {
        TimeSheetEntry e1 = entry(10L, LocalDate.of(2026, 1, 15), 8, TimeSheetEntryType.WORK);
        TimeSheetEntry e2 = entry(11L, LocalDate.of(2026, 1, 16), 4, TimeSheetEntryType.WORK);
        TimeSheet timeSheet = timeSheet(1L, START, END, List.of(e1, e2));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        TimeSheetResult result = timeSheetService.removeEntry(1L, 10L);

        assertThat(result.entries()).hasSize(1);
        assertThat(result.entries().getFirst().id()).isEqualTo(11L);
        verify(timeSheetRepository).save(timeSheet);
    }

    @Test
    void removeEntry_NotFound_Throws() {
        TimeSheet timeSheet = timeSheet(1L, START, END);
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        assertThatThrownBy(() -> timeSheetService.removeEntry(1L, 999L))
                .isInstanceOf(TimeSheetEntryNotFoundException.class);

        verify(timeSheetRepository, never()).save(any());
    }

    @Test
    void removeEntry_ApprovedTimeSheet_Throws() {
        TimeSheetEntry e1 = entry(10L, LocalDate.of(2026, 1, 15), 8, TimeSheetEntryType.WORK);
        TimeSheet timeSheet = approved(1L, START, END, 99L, List.of(e1));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        assertThatThrownBy(() -> timeSheetService.removeEntry(1L, 10L))
                .isInstanceOf(TimeSheetAlreadyApprovedException.class);

        verify(timeSheetRepository, never()).save(any());
    }

    @Test
    void removeEntry_SubmittedTimeSheet_Throws() {
        TimeSheetEntry e1 = entry(10L, LocalDate.of(2026, 1, 15), 8, TimeSheetEntryType.WORK);
        TimeSheet timeSheet = submitted(1L, START, END, List.of(e1));
        when(timeSheetRepository.findById(1L)).thenReturn(Optional.of(timeSheet));

        assertThatThrownBy(() -> timeSheetService.removeEntry(1L, 10L))
                .isInstanceOf(InvalidTimeSheetStatusException.class);

        verify(timeSheetRepository, never()).save(any());
    }

    @Test
    void removeEntry_TimeSheetNotFound_Throws() {
        when(timeSheetRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> timeSheetService.removeEntry(99L, 10L))
                .isInstanceOf(TimeSheetNotFoundException.class);

        verify(timeSheetRepository, never()).save(any());
    }
}
