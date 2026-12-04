package com.example.backend.payroll.shared;

import com.example.backend.payroll.domain.shared.exception.InvalidDateRangeException;
import com.example.backend.payroll.domain.shared.model.DateRange;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

public class DateRangeTest {
    @Test
    void nullEnd_IsAllowed_AndMeansIndefinite() {
        DateRange range = new DateRange(LocalDate.of(2026, 1, 1), null);
        assertThat(range.isIndefinite()).isTrue();
        assertThat(range.end()).isNull();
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

    @Test
    void indefiniteRange_ContainsDatesAfterStart() {
        DateRange range = new DateRange(LocalDate.of(2026, 1, 1), null);
        assertThat(range.contains(LocalDate.of(2026, 1, 1))).isTrue();
        assertThat(range.contains(LocalDate.of(2030, 12, 31))).isTrue();
        assertThat(range.contains(LocalDate.of(2025, 12, 31))).isFalse();
    }

    @Test
    void indefiniteRange_OverlapsBoundedAndOtherIndefinite() {
        DateRange indefinite = new DateRange(LocalDate.of(2026, 1, 1), null);
        DateRange bounded = new DateRange(LocalDate.of(2026, 6, 1), LocalDate.of(2026, 6, 30));
        assertThat(indefinite.overlaps(bounded)).isTrue();
        assertThat(bounded.overlaps(indefinite)).isTrue();
        assertThat(indefinite.overlaps(new DateRange(LocalDate.of(2027, 1, 1), null))).isTrue();

        DateRange beforeStart = new DateRange(LocalDate.of(2025, 1, 1), LocalDate.of(2025, 12, 31));
        assertThat(indefinite.overlaps(beforeStart)).isFalse();
    }
}
