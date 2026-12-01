package com.example.backend.payroll.accrual;

import com.example.backend.payroll.domain.accrual.model.*;
import com.example.backend.payroll.domain.accrual.policy.BonusPolicy;
import com.example.backend.payroll.domain.accrual.policy.HolidayPolicy;
import com.example.backend.payroll.domain.accrual.policy.NightShiftPolicy;
import com.example.backend.payroll.domain.accrual.policy.OvertimePolicy;
import com.example.backend.payroll.domain.accrual.service.AccrualCalculator;
import com.example.backend.payroll.domain.shared.model.*;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Currency;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

class AccrualCalculatorTest {

    private static final Currency BYN = Currency.getInstance("BYN");
    private static final DateRange MARCH_2026 = new DateRange(
            LocalDate.of(2026, 3, 1),
            LocalDate.of(2026, 3, 31)
    );

    private final OvertimePolicy overtimePolicy = new OvertimePolicy(new BigDecimal("1.5"), new BigDecimal("2.0"));
    private final NightShiftPolicy nightPolicy = new NightShiftPolicy(Percentage.of(20));
    private final HolidayPolicy holidayPolicy = new HolidayPolicy(new BigDecimal("2.0"));
    private final BonusPolicy bonusPolicy = new BonusPolicy();
    private final AccrualCalculator calculator = new AccrualCalculator(
            overtimePolicy, nightPolicy, holidayPolicy, bonusPolicy
    );

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
    }

    private static HoursSummary hours(String regular, String overtime, String night, String holiday) {
        return HoursSummary.of(Map.of(
                HourType.REGULAR, new BigDecimal(regular),
                HourType.OVERTIME, new BigDecimal(overtime),
                HourType.NIGHT, new BigDecimal(night),
                HourType.HOLIDAY, new BigDecimal(holiday)
        ));
    }

    private static BonusRule fixed(String amount) {
        return BonusRule.create(
                "Фикс премия",
                BonusType.FIXED,
                BonusPeriodicity.MONTHLY,
                money(amount),
                null,
                null,
                1L,
                null,
                LocalDate.of(2020, 1, 1),
                LocalDate.of(2030, 12, 31)
        );
    }

    private static List<String> codes(AccrualResult result) {
        return result.lines().stream().map(AccrualLine::code).toList();
    }

    @Nested
    class LineComposition {

        @Test
        void no_hours_and_no_bonus_yields_empty_lines() {
            AccrualResult result = calculator.calculate(
                    MARCH_2026, BYN, money("1000"), money("100"),
                    hours("0", "0", "0", "0"), List.of(), null, null
            );

            assertThat(result.lines()).isEmpty();
            assertThat(result.total()).isEqualTo(Money.zero(BYN));
        }

        @Test
        void adds_line_only_for_non_zero_accrual() {
            AccrualResult result = calculator.calculate(
                    MARCH_2026, BYN, money("1000"), money("100"),
                    hours("0", "0", "10", "0"), List.of(), null, null
            );

            assertThat(codes(result)).containsExactly("NIGHT");
            assertThat(result.total()).isEqualTo(money("200"));
        }
    }
}
