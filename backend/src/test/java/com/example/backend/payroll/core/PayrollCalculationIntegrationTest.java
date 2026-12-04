package com.example.backend.payroll.core;

import com.example.backend.payroll.domain.accrual.model.BonusPeriodicity;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.model.BonusType;
import com.example.backend.payroll.domain.accrual.policy.BonusPolicy;
import com.example.backend.payroll.domain.accrual.policy.HolidayPolicy;
import com.example.backend.payroll.domain.accrual.policy.NightShiftPolicy;
import com.example.backend.payroll.domain.accrual.policy.OvertimePolicy;
import com.example.backend.payroll.domain.accrual.service.AccrualCalculator;
import com.example.backend.payroll.domain.base.model.SalesSummary;
import com.example.backend.payroll.domain.base.model.WorkVolumeSummary;
import com.example.backend.payroll.domain.base.policy.*;
import com.example.backend.payroll.domain.core.model.*;
import com.example.backend.payroll.domain.core.service.PayrollCalculator;
import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.deduction.model.DeductionBase;
import com.example.backend.payroll.domain.deduction.model.DeductionType;
import com.example.backend.payroll.domain.deduction.policy.DeductionPolicy;
import com.example.backend.payroll.domain.deduction.service.DeductionCalculator;
import com.example.backend.payroll.domain.employer.model.EmployerContribution;
import com.example.backend.payroll.domain.employer.policy.EmployerContributionPolicy;
import com.example.backend.payroll.domain.employer.service.EmployerCalculator;
import com.example.backend.payroll.domain.net.exception.InvalidNetException;
import com.example.backend.payroll.domain.net.service.NetCalculator;
import com.example.backend.payroll.domain.shared.model.*;
import com.example.backend.payroll.domain.shared.model.Period;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.model.TaxReliefInput;
import com.example.backend.payroll.domain.statutory.policy.IncomeTaxPolicy;
import com.example.backend.payroll.domain.statutory.policy.SocialContributionPolicy;
import com.example.backend.payroll.domain.statutory.service.StatutoryCalculator;
import com.example.backend.shared.model.PaymentSystem;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.*;
import java.util.Currency;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class PayrollCalculationIntegrationTest {

    private static final Currency BYN = Currency.getInstance("BYN");
    private static final Clock CLOCK = Clock.fixed(
            Instant.parse("2026-10-31T10:00:00Z"), ZoneOffset.UTC);
    private static final LocalDateTime CALCULATED_AT =
            LocalDateTime.ofInstant(CLOCK.instant(), ZoneOffset.UTC);
    private static final Long CONTRACT_ID = 15L;
    private static final Long EMPLOYEE_ID = 7L;
    private static final DateRange OCT_2026 = new DateRange(
            LocalDate.of(2026, 10, 1), LocalDate.of(2026, 10, 31));

    private final BasePayResolver basePayResolver = new BasePayResolver(List.of(
            new MonthlySalaryBasePayPolicy(),
            new HourlyRateBasePayPolicy(),
            new TariffBasePayPolicy(),
            new PieceworkBasePayPolicy(),
            new CommissionBasePayPolicy()
    ));
    private final AccrualCalculator accrual = new AccrualCalculator(
            new OvertimePolicy(new BigDecimal("0.5"), new BigDecimal("1.0")),
            new NightShiftPolicy(new BigDecimal("0.2")),
            new HolidayPolicy(new BigDecimal("1.0")),
            new BonusPolicy()
    );
    private final StatutoryCalculator statutory =
            new StatutoryCalculator(new IncomeTaxPolicy(), new SocialContributionPolicy());
    private final DeductionCalculator deduction =
            new DeductionCalculator(new DeductionPolicy());
    private final NetCalculator net = new NetCalculator();
    private final EmployerCalculator employer =
            new EmployerCalculator(new EmployerContributionPolicy());
    private final PayrollCalculator calculator = new PayrollCalculator(
            basePayResolver, accrual, statutory, deduction, net, employer);

    private static Money byn(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
    }

    private static HoursSummary hours(String total, String overtimeInFirstTwo, String overtimeAfterFirstTwo, String night, String holiday) {
        return new HoursSummary(new BigDecimal(total), Map.of(
                SurchargeHourType.OVERTIME_FIRST_TWO, new BigDecimal(overtimeInFirstTwo),
                SurchargeHourType.OVERTIME_SUBSEQUENT, new BigDecimal(overtimeAfterFirstTwo),
                SurchargeHourType.NIGHT, new BigDecimal(night),
                SurchargeHourType.HOLIDAY, new BigDecimal(holiday)
        ));
    }

    private static DateRange activeRange() {
        return new DateRange(LocalDate.of(2020, 1, 1), LocalDate.of(2030, 12, 31));
    }

    private static StatutoryRate incomeTax13() {
        return StatutoryRate.create("INCOME_TAX", Percentage.of(13), null, activeRange());
    }

    private static StatutoryRate socialEmployee1() {
        return StatutoryRate.create("SOCIAL_EMPLOYEE", Percentage.of(1), null, activeRange());
    }

    private static StatutoryRate incomeTax0() {
        return StatutoryRate.create("INCOME_TAX", Percentage.of(0), null, activeRange());
    }

    private static StatutoryRate socialEmployee0() {
        return StatutoryRate.create("SOCIAL_EMPLOYEE", Percentage.of(0), null, activeRange());
    }

    private static EmployerContribution fszn34() {
        return EmployerContribution.create("FSZN_EMPLOYER", Percentage.of(34), activeRange());
    }

    private static TaxReliefInput taxReliefInput(int childrenCount) {
        Money zero = Money.zero(BYN);
        return new TaxReliefInput(
                Money.of(216, BYN),
                Money.of(1308, BYN),
                false,
                Math.max(0, childrenCount),
                Money.of(120, BYN),
                zero
        );
    }

    private static PayrollInput input(
            PaymentSystem system,
            Money rate,
            BigDecimal tariffCoeff,
            HoursSummary hours,
            BigDecimal normHours,
            WorkVolumeSummary volume,
            SalesSummary sales,
            List<BonusRule> bonuses,
            List<Deduction> deductions,
            StatutoryRate tax,
            StatutoryRate social,
            List<EmployerContribution> employerContribs
    ) {
        return new PayrollInput(
                CONTRACT_ID,
                EMPLOYEE_ID,
                BYN,
                system,
                rate,
                tariffCoeff,
                null,
                Period.of(2026, 10),
                hours,
                normHours,
                volume,
                sales,
                bonuses,
                tax,
                social,
                taxReliefInput(0),
                deductions,
                employerContribs,
                CLOCK
        );
    }

    // =====================================================================
    @Nested
    class HourlyRate {

        @Test
        void full_month_no_accruals() {
            // base = 11.90 × 168 = 1999.20
            // tax  = 1999.20 × 13% = 259.896 → 259.90
            // social = 1999.20 × 1% = 19.992 → 19.99
            // withholdings = 279.89
            // net = 1999.20 - 279.89 = 1719.31
            // employer = 1999.20 × 34% = 679.728 → 679.73
            // employerCost = 1999.20 + 679.73 = 2678.93
            Payroll p = calculator.calculate(input(
                    PaymentSystem.HOURLY_RATE, byn("11.90"), BigDecimal.ONE,
                    hours("168", "0", "0", "0", "0"), null, null, null,
                    List.of(), List.of(), incomeTax13(), socialEmployee1(), List.of(fszn34())
            ));

            assertThat(p.getContractId()).isEqualTo(CONTRACT_ID);
            assertThat(p.getEmployeeId()).isEqualTo(EMPLOYEE_ID);
            assertThat(p.getPeriod()).isEqualTo(OCT_2026);
            assertThat(p.getCurrency()).isEqualTo(BYN);
            assertThat(p.getStatus()).isEqualTo(PayrollStatus.CALCULATED);
            assertThat(p.getGross()).isEqualTo(byn("1999.20"));
            assertThat(p.getWithholdings()).isEqualTo(byn("279.89"));
            assertThat(p.getNet()).isEqualTo(byn("1719.31"));
            assertThat(p.getEmployerCost()).isEqualTo(byn("2678.93"));
            assertThat(p.getCalculatedAt()).isEqualTo(CALCULATED_AT);
            assertThat(p.getLines()).extracting(PayrollLine::type)
                    .containsExactly(
                            PayrollLineType.BASE,
                            PayrollLineType.STATUTORY_WITHHOLDING,
                            PayrollLineType.STATUTORY_WITHHOLDING,
                            PayrollLineType.EMPLOYER_CONTRIBUTION
                    );
        }

        @Test
        void overtime_only() {
            // base = 100 × 160 = 16000
            // overtime 2ч (first two) = 100 × 0.5 × 2 = 100
            // gross = 16100
            // tax = 16100 × 13% = 2093.00
            // social = 16100 × 1% = 161.00
            // withholdings = 2093.00 + 161.00 = 2254.00
            // net = 16100.00 - 2254.00 = 13846.00
            // employer = 16100 × 34% = 5474.00
            // employerCost = 16100 + 5474 = 21574.00
            Payroll p = calculator.calculate(input(
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE,
                    hours("160", "2", "0", "0", "0"), null, null, null,
                    List.of(), List.of(), incomeTax13(), socialEmployee1(), List.of(fszn34())
            ));

            assertThat(p.getGross()).isEqualTo(byn("16100.00"));
            assertThat(p.getWithholdings()).isEqualTo(byn("2254.00"));
            assertThat(p.getNet()).isEqualTo(byn("13846.00"));
            assertThat(p.getEmployerCost()).isEqualTo(byn("21574.00"));
            assertThat(p.getLines()).extracting(PayrollLine::type)
                    .containsExactly(
                            PayrollLineType.BASE,
                            PayrollLineType.OVERTIME,
                            PayrollLineType.STATUTORY_WITHHOLDING,
                            PayrollLineType.STATUTORY_WITHHOLDING,
                            PayrollLineType.EMPLOYER_CONTRIBUTION
                    );
        }

        @Test
        void overtime_above_two_hours_uses_subsequent_multiplier() {
            // firstTwo 2ч = 100 × 0.5 × 2 = 100
            // subsequent 2ч = 100 × 1.0 × 2 = 200
            // base = 100 × 160 = 16000 -> gross = 16300
            Payroll p = calculator.calculate(input(
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE,
                    hours("160", "2", "2", "0", "0"), null, null, null,
                    List.of(), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("16300.00"));
            assertThat(p.getLines())
                    .filteredOn(l -> l.type() == PayrollLineType.OVERTIME)
                    .extracting(PayrollLine::amount)
                    .containsExactly(byn("100.00"), byn("200.00"));
        }

        @Test
        void night_and_holiday_combined() {
            // base = 100 × 160 = 16000
            // night 10ч = 100 × 10 × 0.20 = 200
            // holiday 8ч = 100 × 8 × 1.0 = 800
            // gross = 17000
            // tax = 17000 × 13% = 2210.00
            // social = 170.00
            // withholdings = 2210.00 + 170.00 = 2380.00
            // net = 17000 - 2210 - 170 = 14620.00
            // employer = 17000 × 34% = 5780.00
            // employerCost = 17000 + 5780 = 22780.00
            Payroll p = calculator.calculate(input(
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE,
                    hours("160", "0", "0", "10", "8"), null, null, null,
                    List.of(), List.of(), incomeTax13(), socialEmployee1(), List.of(fszn34())
            ));

            assertThat(p.getGross()).isEqualTo(byn("17000.00"));
            assertThat(p.getWithholdings()).isEqualTo(byn("2380.00"));
            assertThat(p.getNet()).isEqualTo(byn("14620.00"));
            assertThat(p.getEmployerCost()).isEqualTo(byn("22780.00"));
            assertThat(p.getLines()).extracting(PayrollLine::type)
                    .contains(PayrollLineType.NIGHT, PayrollLineType.HOLIDAY);
        }
    }

    // =====================================================================
    @Nested
    class MonthlySalary {

        @Test
        void full_month() {
            // base = 3200 × (160/160) = 3200
            // tax = 416.00, social = 32.00, net = 2752.00
            // employer = 1088.00, cost = 4288.00
            Payroll p = calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("3200"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(), incomeTax13(), socialEmployee1(), List.of(fszn34())
            ));

            assertThat(p.getGross()).isEqualTo(byn("3200.00"));
            assertThat(p.getWithholdings()).isEqualTo(byn("448.00"));
            assertThat(p.getNet()).isEqualTo(byn("2752.00"));
            assertThat(p.getEmployerCost()).isEqualTo(byn("4288.00"));
        }

        @Test
        void partial_month_120_of_160() {
            // base = 3000 × (120/160) = 2250
            // tax = 292.50, social = 22.50, net = 1935.00
            // employer = 765.00, cost = 3015.00
            Payroll p = calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("3000"), BigDecimal.ONE,
                    hours("120", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(), incomeTax13(), socialEmployee1(), List.of(fszn34())
            ));

            assertThat(p.getGross()).isEqualTo(byn("2250.00"));
            assertThat(p.getNet()).isEqualTo(byn("1935.00"));
            assertThat(p.getEmployerCost()).isEqualTo(byn("3015.00"));
        }

        @Test
        void cap_ratio_at_one_when_regular_exceeds_norm() {
            // ratio = min(200/160, 1.0) = 1.0 → base = 3000
            Payroll p = calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("3000"), BigDecimal.ONE,
                    hours("200", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("3000.00"));
        }
    }

    // =====================================================================
    @Nested
    class Tariff {

        @Test
        void applies_coefficient() {
            // base = 1000 × 1.5 × (160/160) = 1500
            Payroll p = calculator.calculate(input(
                    PaymentSystem.TARIFF, byn("1000"), new BigDecimal("1.5"),
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("1500.00"));
        }
    }

    // =====================================================================
    @Nested
    class Piecework {

        @Test
        void calculates_by_units() {
            // base = 4.20 × 250 = 1050
            Payroll p = calculator.calculate(input(
                    PaymentSystem.PIECEWORK, byn("4.20"), BigDecimal.ONE,
                    hours("100", "0", "0", "0", "0"), null,
                    new WorkVolumeSummary(CONTRACT_ID, OCT_2026, new BigDecimal("250")),
                    null,
                    List.of(), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("1050.00"));
        }
    }

    // =====================================================================
    @Nested
    class Commission {

        @Test
        void calculates_percent_of_sales() {
            // base = 20000 × 15% = 3000
            Payroll p = calculator.calculate(input(
                    PaymentSystem.COMMISSION, byn("15"), BigDecimal.ONE,
                    null, null, null,
                    new SalesSummary(CONTRACT_ID, OCT_2026, byn("20000")),
                    List.of(), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("3000.00"));
        }
    }

    // =====================================================================
    @Nested
    class Bonus {

        @Test
        void fixed_bonus_is_added_to_gross() {
            // base = 100 × 160 = 16000, bonus fixed = 500 → gross = 16500
            BonusRule fixed = BonusRule.create(
                    "Fixed", BonusType.FIXED, BonusPeriodicity.MONTHLY,
                    byn("500"), null, null, CONTRACT_ID, null,
                    LocalDate.of(2020, 1, 1), LocalDate.of(2030, 12, 31));
            Payroll p = calculator.calculate(input(
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), null, null, null,
                    List.of(fixed), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("16500.00"));
            assertThat(p.getLines()).extracting(PayrollLine::code).contains("BONUS_FIXED");
        }

        @Test
        void percent_base_bonus_is_percent_of_base_only() {
            // base = 1000, bonus 20% base = 200 → gross = 1200
            BonusRule pct = BonusRule.create(
                    "PctBase", BonusType.PERCENT_BASE, BonusPeriodicity.MONTHLY,
                    null, Percentage.of(20), null, CONTRACT_ID, null,
                    LocalDate.of(2020, 1, 1), LocalDate.of(2030, 12, 31));
            Payroll p = calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("1000"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(pct), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("1200.00"));
        }

        @Test
        void inactive_bonus_is_skipped() {
            // правило действует только в 2020, период — октябрь 2026
            BonusRule expired = BonusRule.create(
                    "Expired", BonusType.FIXED, BonusPeriodicity.MONTHLY,
                    byn("500"), null, null, CONTRACT_ID, null,
                    LocalDate.of(2020, 1, 1), LocalDate.of(2020, 12, 31));
            Payroll p = calculator.calculate(input(
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), null, null, null,
                    List.of(expired), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("16000.00"));
            assertThat(p.getLines()).extracting(PayrollLine::code)
                    .doesNotContain("BONUS_FIXED");
        }

        @Test
        void quarterly_bonus_applies_only_in_quarter_end_month() {
            // март (Q1) → бонус; апрель → нет (см. BonusPeriodicity)
            BonusRule quarterly = BonusRule.create(
                    "Quarterly", BonusType.FIXED, BonusPeriodicity.QUARTERLY,
                    byn("500"), null, null, CONTRACT_ID, null,
                    LocalDate.of(2020, 1, 1), LocalDate.of(2030, 12, 31));

            PayrollInput march = new PayrollInput(
                    CONTRACT_ID, EMPLOYEE_ID, BYN,
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE, null,
                    Period.of(2026, 3),
                    hours("160", "0", "0", "0", "0"), null, null, null,
                    List.of(quarterly), incomeTax0(), socialEmployee0(), taxReliefInput(0), List.of(), List.of(), CLOCK);
            assertThat(calculator.calculate(march).getLines())
                    .extracting(PayrollLine::code)
                    .contains("BONUS_FIXED");

            PayrollInput april = new PayrollInput(
                    CONTRACT_ID, EMPLOYEE_ID, BYN,
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE, null,
                    Period.of(2026, 4),
                    hours("160", "0", "0", "0", "0"), null, null, null,
                    List.of(quarterly), incomeTax0(), socialEmployee0(), taxReliefInput(0), List.of(), List.of(), CLOCK);
            assertThat(calculator.calculate(april).getLines())
                    .extracting(PayrollLine::code)
                    .doesNotContain("BONUS_FIXED");
        }
    }

    // =====================================================================
    @Nested
    class Deductions {

        @Test
        void fixed_deduction_reduces_net_not_gross() {
            // base = 2000, tax = 260, social = 20
            // fixed deduction 120
            // net = 2000 - 260 - 20 - 120 = 1600
            Deduction ins = Deduction.create(
                    CONTRACT_ID, DeductionType.INSURANCE, "Insurance",
                    null, byn("120"), null, activeRange());
            Payroll p = calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("2000"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(ins), incomeTax13(), socialEmployee1(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("2000.00"));
            assertThat(p.getNet()).isEqualTo(byn("1600.00"));
        }

        @Test
        void alimony_percent_of_gross_minus_tax() {
            // base = 2000, tax = 260, social = 20
            // alimony 25% от (gross - tax) = (2000 - 260) × 25% = 435
            // net = 2000 - 260 - 20 - 435 = 1285
            // ⚠️ Если PayrollCalculator передаёт в DeductionCalculator totalStatutory
            //    (tax + social), а не tax, то получится (2000 - 280) × 25% = 430,
            //    net = 1290. См. пояснение после теста.
            Deduction alimony = Deduction.create(
                    CONTRACT_ID, DeductionType.ALIMONY, "Alimony",
                    Percentage.of(25), null, DeductionBase.GROSS_MINUS_TAX,
                    activeRange());
            Payroll p = calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("2000"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(alimony), incomeTax13(), socialEmployee1(), List.of()
            ));

            assertThat(p.getNet()).isEqualTo(byn("1285.00"));
        }
    }

    // =====================================================================
    @Nested
    class IncomeTaxWithThreshold {

        @Test
        void threshold_subtracted_from_gross() {
            // gross = 2500, threshold 600 → taxable = 1900 → tax = 247
            // social = 25
            // withholdings = 272, net = 2228
            StatutoryRate withThreshold = StatutoryRate.create(
                    "INCOME_TAX", Percentage.of(13), byn("600"), activeRange());
            Payroll p = calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("2500"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(), withThreshold, socialEmployee1(), List.of()
            ));

            assertThat(p.getWithholdings()).isEqualTo(byn("272.00"));
            assertThat(p.getNet()).isEqualTo(byn("2228.00"));
        }
    }

    // =====================================================================
    @Nested
    class ZeroAndEdgeCases {

        @Test
        void zero_hours_gives_zero_gross() {
            Payroll p = calculator.calculate(input(
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE,
                    hours("0", "0", "0", "0", "0"), null, null, null,
                    List.of(), List.of(), incomeTax13(), socialEmployee1(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("0.00"));
            assertThat(p.getWithholdings()).isEqualTo(byn("0.00"));
            assertThat(p.getNet()).isEqualTo(byn("0.00"));
            assertThat(p.getEmployerCost()).isEqualTo(byn("0.00"));
        }

        @Test
        void zero_tax_and_social_gives_net_equal_gross() {
            Payroll p = calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("1000"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(), incomeTax0(), socialEmployee0(), List.of()
            ));

            assertThat(p.getGross()).isEqualTo(byn("1000.00"));
            assertThat(p.getWithholdings()).isEqualTo(byn("0.00"));
            assertThat(p.getNet()).isEqualTo(byn("1000.00"));
        }

        @Test
        void deductions_exceeding_50_percent_of_net_after_tax_throws() {
            // base = 1000, tax = 130, social = 10 → net after tax = 860
            // 50% от 860 = 430; deduction = 900 > 430 → InvalidNetException
            Deduction debt = Deduction.create(
                    CONTRACT_ID, DeductionType.COURT, "Debt",
                    null, byn("900"), null, activeRange());

            assertThatThrownBy(() -> calculator.calculate(input(
                    PaymentSystem.MONTHLY_SALARY, byn("1000"), BigDecimal.ONE,
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), List.of(debt), incomeTax13(), socialEmployee1(), List.of()
            ))).isInstanceOf(InvalidNetException.class);
        }
    }

    // =====================================================================
    @Nested
    class FullScenario {

        @Test
        void hourly_overtime_night_holiday_bonus_tax_social_employer() {
            // base     = 100 × 160 = 16000
            // overtime = 100 × 0.5 × 2 + 100 × 1.0 × 2 = 300
            // night    = 100 × 10 × 0.2 = 200
            // holiday  = 100 × 8 × 1.0 = 800
            // bonus fixed = 500
            // gross = 16000 + 300 + 200 + 800 + 500 = 17800
            // tax = 17800 × 13% = 2314
            // social = 178
            // withholdings = 2314 + 178 = 2492
            // deductions = 0
            // net = 17800 - 2314 - 178 = 15308
            // employer = 17800 × 34% = 6052
            // employerCost = 17800 + 6052 = 23852
            BonusRule fixed = BonusRule.create(
                    "Fixed", BonusType.FIXED, BonusPeriodicity.MONTHLY,
                    byn("500"), null, null, CONTRACT_ID, null,
                    LocalDate.of(2020, 1, 1), LocalDate.of(2030, 12, 31));

            Payroll p = calculator.calculate(input(
                    PaymentSystem.HOURLY_RATE, byn("100"), BigDecimal.ONE,
                    hours("160", "2", "2", "10", "8"), null, null, null,
                    List.of(fixed), List.of(), incomeTax13(), socialEmployee1(), List.of(fszn34())
            ));

            assertThat(p.getGross()).isEqualTo(byn("17800.00"));
            assertThat(p.getWithholdings()).isEqualTo(byn("2492.00"));
            assertThat(p.getNet()).isEqualTo(byn("15308.00"));
            assertThat(p.getEmployerCost()).isEqualTo(byn("23852.00"));
            assertThat(p.getLines()).extracting(PayrollLine::type)
                    .containsExactly(
                            PayrollLineType.BASE,
                            PayrollLineType.OVERTIME,
                            PayrollLineType.OVERTIME,
                            PayrollLineType.NIGHT,
                            PayrollLineType.HOLIDAY,
                            PayrollLineType.BONUS,
                            PayrollLineType.STATUTORY_WITHHOLDING,
                            PayrollLineType.STATUTORY_WITHHOLDING,
                            PayrollLineType.EMPLOYER_CONTRIBUTION
                    );
        }
    }

    @Nested
    class TaxRelief {

        @Test
        void applies_self_and_children_deductions_when_gross_within_limit() {
            // gross = 1000.00 (<= 1308.00)
            // relief = 216.00 (self) + 2 * 120.00 (children) = 456.00
            // taxableBase = 1000.00 - 456.00 = 544.00
            // tax = 544.00 * 13% = 70.72
            // social = 1000.00 * 1% = 10.00
            // withholdings = 80.72, net = 919.28
            PayrollInput reliefInput = new PayrollInput(
                    CONTRACT_ID, EMPLOYEE_ID, BYN,
                    PaymentSystem.MONTHLY_SALARY, byn("1000"), BigDecimal.ONE, null,
                    Period.of(2026, 10),
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), incomeTax13(), socialEmployee1(),
                    taxReliefInput(2), List.of(), List.of(), CLOCK
            );

            Payroll p = calculator.calculate(reliefInput);

            assertThat(p.getGross()).isEqualTo(byn("1000.00"));
            assertThat(p.getWithholdings()).isEqualTo(byn("80.72"));
            assertThat(p.getNet()).isEqualTo(byn("919.28"));
        }

        @Test
        void skips_self_deduction_above_limit_but_keeps_children_deduction() {
            // gross = 2000.00 (> 1308.00) -> selfDeduction skipped
            // relief = 2 * 120.00 = 240.00
            // taxableBase = 2000.00 - 240.00 = 1760.00
            // tax = 1760.00 * 13% = 228.80
            // social = 2000.00 * 1% = 20.00
            // withholdings = 248.80, net = 1751.20
            PayrollInput reliefInput = new PayrollInput(
                    CONTRACT_ID, EMPLOYEE_ID, BYN,
                    PaymentSystem.MONTHLY_SALARY, byn("2000"), BigDecimal.ONE, null,
                    Period.of(2026, 10),
                    hours("160", "0", "0", "0", "0"), new BigDecimal("160"), null, null,
                    List.of(), incomeTax13(), socialEmployee1(),
                    taxReliefInput(2), List.of(), List.of(), CLOCK
            );

            Payroll p = calculator.calculate(reliefInput);

            assertThat(p.getGross()).isEqualTo(byn("2000.00"));
            assertThat(p.getWithholdings()).isEqualTo(byn("248.80"));
            assertThat(p.getNet()).isEqualTo(byn("1751.20"));
        }
    }
}
