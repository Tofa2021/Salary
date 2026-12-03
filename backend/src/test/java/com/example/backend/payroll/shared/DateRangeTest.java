package com.example.backend.payroll.shared;

import com.example.backend.payroll.domain.shared.exception.InvalidDateRangeException;
import com.example.backend.payroll.domain.shared.model.DateRange;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

public class DateRangeTest {
    @Test
    void nullEnd_ThrowsDomainException_NotNpe() {
        assertThatThrownBy(() -> new DateRange(LocalDate.of(2026, 1, 1), null))
                .isInstanceOf(InvalidDateRangeException.class);
    }

    @Test
    void nullStart_ThrowsDomainException() {
        assertThatThrownBy(() -> new DateRange(null, LocalDate.of(2026, 1, 31)))
                .isInstanceOf(InvalidDateRangeException.class);
    }

    @Test
    void endBeforeStart_Throws() {
        assertThatThrownBy(() -> new DateRange(LocalDate.of(2026, 2, 1), LocalDate.of(2026, 1, 1)))
                .isInstanceOf(InvalidDateRangeException.class);
    }

    @Test
    void validRange_ContainsAndOverlaps() {
        DateRange range = new DateRange(LocalDate.of(2026, 1, 1), LocalDate.of(2026, 1, 31));
        assertThat(range.contains(LocalDate.of(2026, 1, 15))).isTrue();
        assertThat(range.contains(LocalDate.of(2026, 2, 1))).isFalse();
        assertThat(range.overlaps(new DateRange(LocalDate.of(2026, 1, 20), LocalDate.of(2026, 2, 10)))).isTrue();
    }
}
