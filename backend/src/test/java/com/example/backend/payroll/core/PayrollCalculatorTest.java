package com.example.backend.payroll.core;

import com.example.backend.payroll.domain.accrual.model.AccrualLine;
import com.example.backend.payroll.domain.accrual.model.AccrualResult;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.service.AccrualCalculator;
import com.example.backend.payroll.domain.base.model.BasePayInput;
import com.example.backend.payroll.domain.base.model.BasePayResult;
import com.example.backend.payroll.domain.base.model.SalesSummary;
import com.example.backend.payroll.domain.base.model.WorkVolumeSummary;
import com.example.backend.payroll.domain.base.policy.BasePayResolver;
import com.example.backend.payroll.domain.core.model.*;
import com.example.backend.payroll.domain.core.service.PayrollCalculator;
import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.deduction.model.DeductionSummary;
import com.example.backend.payroll.domain.deduction.service.DeductionCalculator;
import com.example.backend.payroll.domain.employer.model.EmployerContribution;
import com.example.backend.payroll.domain.employer.model.EmployerLine;
import com.example.backend.payroll.domain.employer.model.EmployerResult;
import com.example.backend.payroll.domain.employer.service.EmployerCalculator;
import com.example.backend.payroll.domain.net.model.NetResult;
import com.example.backend.payroll.domain.net.service.NetCalculator;
import com.example.backend.payroll.domain.shared.model.*;
import com.example.backend.payroll.domain.shared.model.Period;
import com.example.backend.payroll.domain.statutory.model.StatutoryLine;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.model.StatutoryResult;
import com.example.backend.payroll.domain.statutory.model.TaxReliefInput;
import com.example.backend.payroll.domain.statutory.service.StatutoryCalculator;
import com.example.backend.shared.model.PaymentSystem;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.*;
import java.util.Currency;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PayrollCalculatorTest {
    private static final Currency BYN = Currency.getInstance("BYN");
    private static final Long CONTRACT_ID = 15L;
    private static final Long EMPLOYEE_ID = 7L;
    private static final LocalDate PERIOD_START = LocalDate.of(2026, 10, 1);
    private static final LocalDate PERIOD_END = LocalDate.of(2026, 10, 31);
    private static final DateRange PERIOD_RANGE = new DateRange(PERIOD_START, PERIOD_END);
    private static final Instant FIXED_INSTANT = Instant.parse("2026-11-01T08:15:30Z");

    @Mock
    private BasePayResolver basePayResolver;

    @Mock
    private AccrualCalculator accrualCalculator;

    @Mock
    private StatutoryCalculator statutoryCalculator;

    @Mock
    private DeductionCalculator deductionCalculator;

    @Mock
    private NetCalculator netCalculator;

    @Mock
    private EmployerCalculator employerCalculator;

    private PayrollCalculator payrollCalculator;

    private static Money money(String amount) {
        return Money.of(new BigDecimal(amount), BYN);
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

    @BeforeEach
    void setUp() {
        payrollCalculator = new PayrollCalculator(
                basePayResolver,
                accrualCalculator,
                statutoryCalculator,
                deductionCalculator,
                netCalculator,
                employerCalculator
        );
    }

    @Test
    void calculatesCompletePayrollAndBuildsLines() {
        Period period = Period.of(2026, 10);
        HoursSummary hours = new HoursSummary(new BigDecimal("168"), Map.of(
                SurchargeHourType.OVERTIME, new BigDecimal("4"),
                SurchargeHourType.NIGHT, new BigDecimal("0"),
                SurchargeHourType.HOLIDAY, new BigDecimal("0")
        ));
        BigDecimal normHours = new BigDecimal("168");
        WorkVolumeSummary volume = null;
        SalesSummary sales = null;
        Money rateAmount = money("2000.00");
        BigDecimal tariffCoeff = BigDecimal.ONE;
        List<BonusRule> bonusRules = List.of();
        StatutoryRate incomeTaxRate = null;
        StatutoryRate socialRate = null;
        List<Deduction> deductionsInput = List.of();
        List<EmployerContribution> employerContributionsInput = List.of();
        Clock clock = Clock.fixed(FIXED_INSTANT, ZoneOffset.UTC);

        PayrollInput input = new PayrollInput(
                CONTRACT_ID,
                EMPLOYEE_ID,
                BYN,
                PaymentSystem.HOURLY_RATE,
                rateAmount,
                tariffCoeff,
                null,
                period,
                hours,
                normHours,
                volume,
                sales,
                bonusRules,
                incomeTaxRate,
                socialRate,
                taxReliefInput(0),
                deductionsInput,
                employerContributionsInput,
                clock
        );

        Money base = money("2000.00");
        Money hourlyRate = money("11.90");
        Money accrualTotal = money("500.00");
        Money expectedGross = money("2500.00");
        Money tax = money("325.00");
        Money socialEmployee = money("25.00");
        Money totalStatutory = money("350.00");
        DeductionSummary deductionSummary = new DeductionSummary(List.of(), money("0.00"));
        NetResult netResult = new NetResult(money("350.00"), money("2150.00"));
        Money totalEmployerContributions = money("850.00");
        Money employerCost = money("3350.00");

        BasePayResult basePayResult = new BasePayResult(base, hourlyRate, "Description");
        AccrualResult accrualResult = new AccrualResult(
                List.of(new AccrualLine("OVERTIME", "Overtime pay", accrualTotal)),
                accrualTotal
        );
        StatutoryResult statutoryResult = new StatutoryResult(
                tax,
                socialEmployee,
                List.of(
                        new StatutoryLine("INCOME_TAX", "Income tax", tax),
                        new StatutoryLine("SOCIAL_EMPLOYEE", "Social employee", socialEmployee)
                )
        );
        EmployerResult employerResult = new EmployerResult(
                List.of(new EmployerLine("SOCIAL_EMPLOYER", "Social employer", totalEmployerContributions)),
                totalEmployerContributions,
                employerCost
        );

        when(basePayResolver.resolve(any(BasePayInput.class))).thenReturn(basePayResult);
        when(accrualCalculator.calculate(
                PERIOD_RANGE, BYN, base, hourlyRate, hours, bonusRules, volume, sales
        )).thenReturn(accrualResult);
        when(accrualCalculator.calculateGross(base, accrualResult)).thenReturn(expectedGross);
        when(statutoryCalculator.calculate(expectedGross, incomeTaxRate, socialRate, input.taxRelief()))
                .thenReturn(statutoryResult);
        when(deductionCalculator.calculate(expectedGross, tax, deductionsInput, PERIOD_END))
                .thenReturn(deductionSummary);
        when(netCalculator.calculate(expectedGross, tax, socialEmployee, deductionSummary)).thenReturn(netResult);
        when(employerCalculator.calculate(expectedGross, employerContributionsInput, PERIOD_END))
                .thenReturn(employerResult);

        Payroll result = payrollCalculator.calculate(input);

        assertThat(result.getContractId()).isEqualTo(CONTRACT_ID);
        assertThat(result.getEmployeeId()).isEqualTo(EMPLOYEE_ID);
        assertThat(result.getPeriod()).isEqualTo(PERIOD_RANGE);
        assertThat(result.getCurrency()).isEqualTo(BYN);
        assertThat(result.getStatus()).isEqualTo(PayrollStatus.CALCULATED);
        assertThat(result.getGross()).isEqualTo(expectedGross);
        assertThat(result.getWithholdings()).isEqualTo(totalStatutory);
        assertThat(result.getNet()).isEqualTo(money("2150.00"));
        assertThat(result.getEmployerCost()).isEqualTo(employerCost);
        assertThat(result.getCalculatedAt()).isEqualTo(LocalDateTime.ofInstant(FIXED_INSTANT, ZoneOffset.UTC));
        assertThat(result.getLines())
                .extracting(PayrollLine::type)
                .containsExactly(
                        PayrollLineType.BASE,
                        PayrollLineType.OVERTIME,
                        PayrollLineType.STATUTORY_WITHHOLDING,
                        PayrollLineType.STATUTORY_WITHHOLDING,
                        PayrollLineType.EMPLOYER_CONTRIBUTION
                );

        verify(basePayResolver).resolve(any(BasePayInput.class));
        verify(accrualCalculator).calculate(PERIOD_RANGE, BYN, base, hourlyRate, hours, bonusRules, volume, sales);
        verify(statutoryCalculator).calculate(expectedGross, incomeTaxRate, socialRate, input.taxRelief());
        verify(deductionCalculator).calculate(expectedGross, tax, deductionsInput, PERIOD_END);
        verify(netCalculator).calculate(expectedGross, tax, socialEmployee, deductionSummary);
        verify(employerCalculator).calculate(expectedGross, employerContributionsInput, PERIOD_END);
    }
}
