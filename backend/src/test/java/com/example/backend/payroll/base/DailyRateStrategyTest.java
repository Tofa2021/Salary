package com.example.backend.payroll.base;

import com.example.backend.payroll.domain.base.rate.DailyRateStrategy;
import com.example.backend.payroll.domain.base.rate.RateCalculationContext;
import com.example.backend.payroll.domain.shared.model.HoursSummary;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.RateType;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.math.BigDecimal;
import java.util.Currency;

import static org.assertj.core.api.Assertions.assertThat;

class DailyRateStrategyTest {
    private final DailyRateStrategy strategy = new DailyRateStrategy();

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), Currency.getInstance("BYN"));
    }

    private static RateCalculationContext ctxWithRegular(String hours) {
        return new RateCalculationContext(
                HoursSummary.of(new BigDecimal(hours), BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO),
                null,
                null,
                null
        );
    }

    @Test
    void supports_daily() {
        assertThat(strategy.supports()).isEqualTo(RateType.DAILY);
    }

    @Nested
    class BaseAmount {

        @ParameterizedTest(name = "дневная ставка {0}, отработано {1} ч → {2}")
        @CsvSource({
                "160, 8,  160",
                "160, 16, 320",
                "160, 4,  80",
                "160, 0,  0",
        })
        void converts_hours_to_eight_hour_days(String dailyRate, String hours, String expected) {
            Money result = strategy.baseAmount(money(dailyRate), ctxWithRegular(hours));

            assertThat(result).isEqualTo(money(expected));
        }

        @Test
        void converts_hours_to_days_with_four_decimal_precision() {
            Money result = strategy.baseAmount(money("800"), ctxWithRegular("1"));

            assertThat(result).isEqualTo(money("100"));
        }
    }

    @Nested
    class HourlyRate {

        @Test
        void divides_daily_rate_by_eight() {
            assertThat(strategy.hourlyRate(money("160"), null))
                    .isEqualTo(money("20"));
        }

        @Test
        void ignores_norm_hours_argument() {
            assertThat(strategy.hourlyRate(money("160"), new BigDecimal("168")))
                    .isEqualTo(money("20"));
        }
    }
}
