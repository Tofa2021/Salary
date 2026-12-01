package com.example.backend.payroll.accrual;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.accrual.model.AccrualLine;
import com.example.backend.payroll.domain.accrual.model.BonusPeriodicity;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.model.BonusType;
import com.example.backend.payroll.domain.accrual.policy.BonusPolicy;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Percentage;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Currency;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class BonusPolicyTest {
    private static final Currency BYN = Currency.getInstance("BYN");
    private static final Currency USD = Currency.getInstance("USD");
    private static final DateRange MARCH_2026 = new DateRange(
            LocalDate.of(2026, 3, 1),
            LocalDate.of(2026, 3, 31)
    );

    private final BonusPolicy policy = new BonusPolicy();

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
    }

    private static BonusRule percentGross(int percent) {
        return BonusRule.create(
                "Премия Gross",
                BonusType.PERCENT_GROSS,
                BonusPeriodicity.MONTHLY,
                null,
                Percentage.of(BigDecimal.valueOf(percent)),
                null,
                1L,
                null,
                LocalDate.of(2020, 1, 1),
                LocalDate.of(2030, 12, 31)
        );
    }

    private static BonusRule percentBase(int percent) {
        return BonusRule.create(
                "Премия Оклад",
                BonusType.PERCENT_BASE,
                BonusPeriodicity.MONTHLY,
                null,
                Percentage.of(BigDecimal.valueOf(percent)),
                null,
                1L,
                null,
                LocalDate.of(2020, 1, 1),
                LocalDate.of(2030, 12, 31)
        );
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

    @Nested
    class SingleCalculation {

        @Test
        void percent_of_gross_including_all_accruals() {
            Optional<AccrualLine> result = policy.calculateSingle(
                    percentGross(10), BYN, money("1000"), money("1500"), null, null
            );

            assertThat(result).isPresent();
            assertThat(result.get().amount()).isEqualTo(money("150"));
        }

        @Test
        void zero_percent_yields_empty() {
            Optional<AccrualLine> result = policy.calculateSingle(
                    percentGross(0), BYN, money("1000"), money("1500"), null, null
            );

            assertThat(result).isEmpty();
        }

        @Test
        void percent_of_base_salary_not_gross() {
            Optional<AccrualLine> result = policy.calculateSingle(
                    percentBase(20), BYN, money("1000"), money("1500"), null, null
            );

            assertThat(result).isPresent();
            assertThat(result.get().amount()).isEqualTo(money("200"));
        }

        @Test
        void fixed_ignores_base_and_gross() {
            Optional<AccrualLine> result = policy.calculateSingle(
                    fixed("300"), BYN, money("1000"), money("1500"), null, null
            );

            assertThat(result).isPresent();
            assertThat(result.get().amount()).isEqualTo(money("300"));
        }

        @Test
        void rejects_mismatched_currency_on_fixed_bonus() {
            BonusRule usdFixed = BonusRule.create(
                    "USD бонус",
                    BonusType.FIXED,
                    BonusPeriodicity.MONTHLY,
                    Money.of(new BigDecimal("100"), USD),
                    null,
                    null,
                    1L,
                    null,
                    LocalDate.of(2026, 1, 1),
                    null
            );

            assertThatThrownBy(() -> policy.calculateSingle(
                    usdFixed, BYN, money("1000"), money("1000"), null, null
            )).isInstanceOf(InvalidBonusRuleException.class);
        }
    }

    @Nested
    class PeriodicityAndValidity {

        @Test
        void quarterly_bonus_applies_only_in_quarter_end_months() {
            BonusRule quarterly = BonusRule.create(
                    "Квартальная",
                    BonusType.FIXED,
                    BonusPeriodicity.QUARTERLY,
                    money("500"),
                    null,
                    null,
                    1L,
                    null,
                    LocalDate.of(2026, 1, 1),
                    LocalDate.of(2026, 12, 31)
            );

            DateRange february = new DateRange(LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 28));
            DateRange march = new DateRange(LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 31));

            assertThat(policy.calculate(List.of(quarterly), february, BYN, money("1000"), null, null))
                    .isEmpty();
            assertThat(policy.calculate(List.of(quarterly), march, BYN, money("1000"), null, null))
                    .extracting(AccrualLine::amount)
                    .containsExactly(money("500"));
        }

        @Test
        void one_time_bonus_applies_only_within_period() {
            BonusRule oneTime = BonusRule.create(
                    "Разовая",
                    BonusType.FIXED,
                    BonusPeriodicity.ONE_TIME,
                    money("400"),
                    null,
                    null,
                    1L,
                    null,
                    LocalDate.of(2026, 5, 15),
                    LocalDate.of(2026, 5, 15)
            );

            DateRange may = new DateRange(LocalDate.of(2026, 5, 1), LocalDate.of(2026, 5, 31));
            DateRange june = new DateRange(LocalDate.of(2026, 6, 1), LocalDate.of(2026, 6, 30));

            assertThat(policy.calculate(List.of(oneTime), may, BYN, money("1000"), null, null))
                    .extracting(AccrualLine::amount)
                    .containsExactly(money("400"));
            assertThat(policy.calculate(List.of(oneTime), june, BYN, money("1000"), null, null))
                    .isEmpty();
        }
    }

    @Nested
    class Invariants {

        @Test
        void result_is_never_negative() {
            for (BonusRule rule : List.of(
                    percentGross(0), percentGross(50),
                    percentBase(0), percentBase(50),
                    fixed("0"), fixed("500")
            )) {
                Optional<AccrualLine> result = policy.calculateSingle(
                        rule, BYN, money("1000"), money("1500"), null, null
                );
                result.ifPresent(line -> assertThat(line.amount().isNegative())
                        .as("rule type=%s", rule.getType())
                        .isFalse());
            }
        }
    }
}
