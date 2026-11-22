package com.example.backend.payroll.accrual;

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

import static org.assertj.core.api.Assertions.assertThat;

class BonusPolicyTest {
    private static final LocalDate PERIOD_START = LocalDate.of(2026, 3, 1);
    private static final LocalDate PERIOD_END = LocalDate.of(2026, 3, 31);
    private final BonusPolicy policy = new BonusPolicy();

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), Currency.getInstance("BYN"));
    }

    private static DateRange anyPeriod() {
        return DateRange.of(LocalDate.of(2020, 1, 1), LocalDate.of(2030, 12, 31));
    }

    private static BonusRule percentGross(int percent) {
        return BonusRule.create("Премия Gross", BonusType.PERCENT_GROSS, BonusPeriodicity.MONTHLY,
                Percentage.of(BigDecimal.valueOf(percent)), null, null, null, 1L, anyPeriod());
    }

    private static BonusRule percentSalary(int percent) {
        return BonusRule.create("Премия Оклад", BonusType.PERCENT_SALARY, BonusPeriodicity.MONTHLY,
                Percentage.of(BigDecimal.valueOf(percent)), null, null, null, 1L, anyPeriod());
    }

    private static BonusRule fixed(String amount) {
        return BonusRule.create("Фикс премия", BonusType.FIXED, BonusPeriodicity.MONTHLY,
                null, money(amount), null, null, 1L, anyPeriod());
    }

    @Nested
    class NoRule {

        @Test
        void null_rule_yields_zero_in_base_currency() {
            Money result = policy.calculate(null, money("1000"), money("1500"), null, null, PERIOD_START, PERIOD_END);

            assertThat(result).isEqualTo(Money.zero(Currency.getInstance("BYN")));
        }
    }

    @Nested
    class PercentGross {

        @Test
        void percent_of_gross_including_all_accruals() {
            Money result = policy.calculate(
                    percentGross(10), money("1000"), money("1500"), null, null, PERIOD_START, PERIOD_END);

            assertThat(result).isEqualTo(money("150"));
        }

        @Test
        void zero_percent_yields_zero() {
            Money result = policy.calculate(
                    percentGross(0), money("1000"), money("1500"), null, null, PERIOD_START, PERIOD_END);

            assertThat(result).isEqualTo(Money.zero(Currency.getInstance("BYN")));
        }
    }

    @Nested
    class PercentSalary {

        @Test
        void percent_of_base_salary_not_gross() {
            Money result = policy.calculate(
                    percentSalary(20), money("1000"), money("1500"), null, null, PERIOD_START, PERIOD_END);

            assertThat(result).isEqualTo(money("200"));
        }
    }

    @Nested
    class Fixed {

        @Test
        void ignores_base_and_gross() {
            Money result = policy.calculate(
                    fixed("300"), money("1000"), money("1500"), null, null, PERIOD_START, PERIOD_END);

            assertThat(result).isEqualTo(money("300"));
        }
    }

    @Nested
    class Periodicity {

        @Test
        void quarterly_bonus_applies_only_in_quarter_end_months() {
            BonusRule quarterly = BonusRule.create("Квартальная", BonusType.FIXED, BonusPeriodicity.QUARTERLY,
                    null, money("500"), null, null, 1L, anyPeriod());

            Money inFebruary = policy.calculate(quarterly, money("1000"), money("1000"), null, null,
                    LocalDate.of(2026, 2, 1), LocalDate.of(2026, 2, 28));
            Money inMarch = policy.calculate(quarterly, money("1000"), money("1000"), null, null,
                    LocalDate.of(2026, 3, 1), LocalDate.of(2026, 3, 31));

            assertThat(inFebruary).isEqualTo(Money.zero(Currency.getInstance("BYN")));
            assertThat(inMarch).isEqualTo(money("500"));
        }

        @Test
        void one_time_bonus_applies_only_in_start_month() {
            BonusRule oneTime = BonusRule.create("Разовая", BonusType.FIXED, BonusPeriodicity.ONE_TIME,
                    null, money("400"), null, null, 1L,
                    DateRange.of(LocalDate.of(2026, 5, 1), LocalDate.of(2026, 5, 31)));

            Money inMay = policy.calculate(oneTime, money("1000"), money("1000"), null, null,
                    LocalDate.of(2026, 5, 1), LocalDate.of(2026, 5, 31));
            Money inJune = policy.calculate(oneTime, money("1000"), money("1000"), null, null,
                    LocalDate.of(2026, 6, 1), LocalDate.of(2026, 6, 30));

            assertThat(inMay).isEqualTo(money("400"));
            assertThat(inJune).isEqualTo(Money.zero(Currency.getInstance("BYN")));
        }
    }

    @Nested
    class Invariants {

        @Test
        void result_is_never_negative() {
            for (BonusRule rule : new BonusRule[]{
                    percentGross(0), percentGross(50),
                    percentSalary(0), percentSalary(50),
                    fixed("0"), fixed("500")
            }) {
                Money result = policy.calculate(rule, money("1000"), money("1500"), null, null, PERIOD_START, PERIOD_END);
                assertThat(result.isNegative())
                        .as("rule type=%s", rule.getType())
                        .isFalse();
            }
        }
    }
}
