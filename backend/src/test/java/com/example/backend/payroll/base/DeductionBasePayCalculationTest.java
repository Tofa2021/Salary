package com.example.backend.payroll.base;

import com.example.backend.payroll.domain.base.exception.InvalidBasePayException;
import com.example.backend.payroll.domain.base.model.*;
import com.example.backend.payroll.domain.base.policy.*;
import com.example.backend.payroll.domain.shared.exception.InvalidPercentageException;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.shared.model.PaymentSystem;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Currency;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class DeductionBasePayCalculationTest {

    private static final Currency BYN = Currency.getInstance("BYN");
    private static final DateRange PERIOD = new DateRange(
            LocalDate.of(2026, 11, 1),
            LocalDate.of(2026, 11, 30)
    );

    private BasePayResolver resolver;

    private static void assertNotBlank(String value) {
        assertNotNull(value);
        assertFalse(value.isBlank());
    }

    @BeforeEach
    void setUp() {
        resolver = new BasePayResolver(List.of(
                new MonthlySalaryBasePayPolicy(),
                new HourlyRateBasePayPolicy(),
                new TariffBasePayPolicy(),
                new PieceworkBasePayPolicy(),
                new CommissionBasePayPolicy()
        ));
    }

    @Test
    void monthlySalaryFullNormCalculatesFullSalaryAndHourlyRate() {
        BasePayInput input = new BasePayInput(
                10L,
                PERIOD,
                BYN,
                PaymentSystem.MONTHLY_SALARY,
                Money.of(3200, BYN),
                null,
                BigDecimal.valueOf(160),
                BigDecimal.valueOf(160),
                null,
                null
        );

        BasePayResult result = resolver.resolve(input);

        assertEquals(Money.of(3200, BYN), result.basePay());
        assertEquals(Money.of(20, BYN), result.hourlyRate());
        assertNotBlank(result.description());
    }

    @Test
    void monthlySalaryPartialHoursProportionallyReducesBasePay() {
        BasePayInput input = new BasePayInput(
                10L,
                PERIOD,
                BYN,
                PaymentSystem.MONTHLY_SALARY,
                Money.of(3000, BYN),
                null,
                BigDecimal.valueOf(120),
                BigDecimal.valueOf(160),
                null,
                null
        );

        BasePayResult result = resolver.resolve(input);

        assertEquals(Money.of(2250, BYN), result.basePay());
        assertEquals(Money.of(new BigDecimal("18.75"), BYN), result.hourlyRate());
    }

    @Test
    void hourlyRateCalculatesByRegularHours() {
        BasePayInput input = new BasePayInput(
                11L,
                PERIOD,
                BYN,
                PaymentSystem.HOURLY_RATE,
                Money.of(new BigDecimal("25.50"), BYN),
                null,
                BigDecimal.valueOf(40),
                null,
                null,
                null
        );

        BasePayResult result = resolver.resolve(input);

        assertEquals(Money.of(1020, BYN), result.basePay());
        assertEquals(Money.of(new BigDecimal("25.50"), BYN), result.hourlyRate());
    }

    @Test
    void tariffAppliesPositionCoefficientAndNormRatio() {
        WorkNorm norm = new WorkNorm(2026, 11, BigDecimal.valueOf(160));
        BasePayInput input = new BasePayInput(
                12L,
                PERIOD,
                BYN,
                PaymentSystem.TARIFF,
                Money.of(1000, BYN),
                BigDecimal.valueOf(1.5),
                BigDecimal.valueOf(160),
                norm.normHours(),
                null,
                null
        );

        BasePayResult result = resolver.resolve(input);

        assertEquals(Money.of(1500, BYN), result.basePay());
        assertEquals(Money.of(new BigDecimal("9.38"), BYN), result.hourlyRate());
    }

    @Test
    void pieceworkCalculatesByWorkVolumeSummary() {
        WorkVolumeSummary volume = new WorkVolumeSummary(13L, PERIOD, BigDecimal.valueOf(250));
        BasePayInput input = new BasePayInput(
                13L,
                PERIOD,
                BYN,
                PaymentSystem.PIECEWORK,
                Money.of(new BigDecimal("4.20"), BYN),
                null,
                BigDecimal.valueOf(100),
                null,
                volume,
                null
        );

        BasePayResult result = resolver.resolve(input);

        assertEquals(Money.of(1050, BYN), result.basePay());
        assertEquals(Money.of(new BigDecimal("10.50"), BYN), result.hourlyRate());
    }

    @Test
    void commissionUsesPercentageOnSalesSummary() {
        SalesSummary sales = new SalesSummary(14L, PERIOD, Money.of(20000, BYN));
        BasePayInput input = new BasePayInput(
                14L,
                PERIOD,
                BYN,
                PaymentSystem.COMMISSION,
                Money.of(15, BYN), // 15%
                null,
                null,
                null,
                null,
                sales
        );

        BasePayResult result = resolver.resolve(input);

        assertEquals(Money.of(3000, BYN), result.basePay());
        assertEquals(Money.zero(BYN), result.hourlyRate());
    }

    @Test
    void commissionRejectsRateAboveHundredPercent() {
        SalesSummary sales = new SalesSummary(14L, PERIOD, Money.of(10000, BYN));
        BasePayInput input = new BasePayInput(
                14L,
                PERIOD,
                BYN,
                PaymentSystem.COMMISSION,
                Money.of(150, BYN),
                null,
                null,
                null,
                null,
                sales
        );

        assertThrows(InvalidPercentageException.class, () -> resolver.resolve(input));
    }

    @Test
    void mismatchedContractIdInSalesSummaryThrowsInvalidBasePayException() {
        SalesSummary wrongContractSales = new SalesSummary(999L, PERIOD, Money.of(10000, BYN));
        BasePayInput input = new BasePayInput(
                14L,
                PERIOD,
                BYN,
                PaymentSystem.COMMISSION,
                Money.of(10, BYN),
                null,
                null,
                null,
                null,
                wrongContractSales
        );

        assertThrows(InvalidBasePayException.class, () -> resolver.resolve(input));
    }
}
