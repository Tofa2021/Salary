package com.example.backend.payroll.accrual;

import com.example.backend.payroll.domain.accrual.exception.InvalidBonusRuleException;
import com.example.backend.payroll.domain.accrual.policy.OvertimePolicy;
import com.example.backend.payroll.domain.shared.model.Money;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.util.Currency;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class OvertimePolicyTest {
    private static final Currency BYN = Currency.getInstance("BYN");
    private static final Money RATE = money("100");
    private final OvertimePolicy policy = new OvertimePolicy(new BigDecimal("0.5"), new BigDecimal("1.0"));

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
    }

    @Nested
    class FirstTwoHours {

        @ParameterizedTest(name = "{0} ч → {1}")
        @CsvSource({
                "0,     0",
                "1,     50",
                "2,     100",
                "3,     150",
                "1.5,   75",
        })
        void calculates_surcharge_for_first_two_hours(String hours, String expected) {
            Money result = policy.calculateFirstTwo(RATE, new BigDecimal(hours));

            assertThat(result).isEqualTo(money(expected));
        }

        @Test
        void returns_zero_for_negative_or_zero_hours() {
            assertThat(policy.calculateFirstTwo(RATE, new BigDecimal("-3"))).isEqualTo(Money.zero(BYN));
            assertThat(policy.calculateFirstTwo(RATE, BigDecimal.ZERO)).isEqualTo(Money.zero(BYN));
        }
    }

    @Nested
    class SubsequentHours {

        @ParameterizedTest(name = "{0} ч → {1}")
        @CsvSource({
                "0,     0",
                "1,     100",
                "2,     200",
                "2.5,   250",
        })
        void calculates_surcharge_for_subsequent_hours(String hours, String expected) {
            Money result = policy.calculateSubsequent(RATE, new BigDecimal(hours));

            assertThat(result).isEqualTo(money(expected));
        }

        @Test
        void returns_zero_for_negative_or_zero_hours() {
            assertThat(policy.calculateSubsequent(RATE, new BigDecimal("-2"))).isEqualTo(Money.zero(BYN));
            assertThat(policy.calculateSubsequent(RATE, BigDecimal.ZERO)).isEqualTo(Money.zero(BYN));
        }
    }

    @Nested
    class Contract {

        @Test
        void rejects_null_arguments_in_calculateFirstTwo() {
            assertThatThrownBy(() -> policy.calculateFirstTwo(null, BigDecimal.ONE))
                    .isInstanceOf(InvalidBonusRuleException.class);
            assertThatThrownBy(() -> policy.calculateFirstTwo(RATE, null))
                    .isInstanceOf(InvalidBonusRuleException.class);
        }

        @Test
        void rejects_null_arguments_in_calculateSubsequent() {
            assertThatThrownBy(() -> policy.calculateSubsequent(null, BigDecimal.ONE))
                    .isInstanceOf(InvalidBonusRuleException.class);
            assertThatThrownBy(() -> policy.calculateSubsequent(RATE, null))
                    .isInstanceOf(InvalidBonusRuleException.class);
        }

        @Test
        void rejects_non_positive_first_multiplier() {
            assertThatThrownBy(() -> new OvertimePolicy(BigDecimal.ZERO, BigDecimal.ONE))
                    .isInstanceOf(InvalidBonusRuleException.class);
        }

        @Test
        void rejects_non_positive_subsequent_multiplier() {
            assertThatThrownBy(() -> new OvertimePolicy(BigDecimal.ONE, new BigDecimal("-1")))
                    .isInstanceOf(InvalidBonusRuleException.class);
        }
    }

    @Nested
    class Invariants {

        @Test
        void result_is_never_negative() {
            for (String h : new String[]{"-10", "-0.1", "0", "0.1", "1", "2", "3", "100"}) {
                BigDecimal hours = new BigDecimal(h);
                assertThat(policy.calculateFirstTwo(RATE, hours).isNegative())
                        .as("firstTwo hours=%s", h)
                        .isFalse();
                assertThat(policy.calculateSubsequent(RATE, hours).isNegative())
                        .as("subsequent hours=%s", h)
                        .isFalse();
            }
        }

        @Test
        void result_is_monotonic_in_hours() {
            BigDecimal prevFirst = BigDecimal.ZERO;
            BigDecimal prevSubsequent = BigDecimal.ZERO;
            for (String h : new String[]{"0", "0.5", "1", "1.5", "2", "2.5", "3", "10"}) {
                BigDecimal hours = new BigDecimal(h);
                BigDecimal firstAmount = policy.calculateFirstTwo(RATE, hours).amount();
                BigDecimal subsequentAmount = policy.calculateSubsequent(RATE, hours).amount();

                assertThat(firstAmount)
                        .as("firstTwo hours=%s", h)
                        .isGreaterThanOrEqualTo(prevFirst);
                assertThat(subsequentAmount)
                        .as("subsequent hours=%s", h)
                        .isGreaterThanOrEqualTo(prevSubsequent);

                prevFirst = firstAmount;
                prevSubsequent = subsequentAmount;
            }
        }
    }
}
