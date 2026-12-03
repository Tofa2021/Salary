package com.example.backend.payroll.service;

import com.example.backend.employee.api.EmployeeLookup;
import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.employee.api.dto.EmployeeResult;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.payroll.api.dto.payroll.CalculatePayrollCommand;
import com.example.backend.payroll.application.usecase.CalculatePayrollUseCase;
import com.example.backend.payroll.domain.accrual.port.BonusRuleRepository;
import com.example.backend.payroll.domain.base.port.WorkNormRepository;
import com.example.backend.payroll.domain.core.exception.InvalidPayrollStatusException;
import com.example.backend.payroll.domain.core.model.*;
import com.example.backend.payroll.domain.core.port.PayrollRepository;
import com.example.backend.payroll.domain.core.service.PayrollCalculator;
import com.example.backend.payroll.domain.deduction.port.DeductionRepository;
import com.example.backend.payroll.domain.employer.port.EmployerContributionRepository;
import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Period;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.port.StatutoryRateRepository;
import com.example.backend.position.api.PositionLookup;
import com.example.backend.shared.model.PaymentSystem;
import com.example.backend.timesheet.api.TimeSheetLookup;
import com.example.backend.timesheet.api.dto.TimeSheetSummaryResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;
import java.time.*;
import java.util.Currency;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

public class CalculatePayrollUseCaseTest {
    private static final Currency BYN = Currency.getInstance("BYN");
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-10-31T10:00:00Z"), ZoneOffset.UTC);
    private static final Period PERIOD = Period.of(2026, 10);
    private static final DateRange RANGE = PERIOD.dateRange();
    private static final Long CONTRACT_ID = 15L;
    private static final Long EMPLOYEE_ID = 7L;

    private PayrollCalculator payrollCalculator;
    private PayrollRepository payrollRepository;
    private WorkNormRepository workNormRepository;
    private BonusRuleRepository bonusRuleRepository;
    private StatutoryRateRepository statutoryRateRepository;
    private DeductionRepository deductionRepository;
    private EmployerContributionRepository employerContributionRepository;
    private TimeSheetLookup timeSheetLookup;
    private EmployeeLookup employeeLookup;
    private EmploymentContractLookup contractLookup;
    private PositionLookup positionLookup;

    private CalculatePayrollUseCase useCase;

    private static EmploymentContractResult contract(PaymentSystem system) {
        return new EmploymentContractResult(
                CONTRACT_ID, EMPLOYEE_ID, 1L, null, "C-15",
                LocalDate.of(2026, 1, 1), null, null,
                null, null, system, new BigDecimal("1000"), 40, true, true);
    }

    private static EmployeeResult employee() {
        return new EmployeeResult(EMPLOYEE_ID, "P-7", "Иванов", "Иван", "Иванович",
                LocalDate.of(2026, 1, 1), null, 0);
    }

    private static TimeSheetSummaryResult timesheet() {
        return new TimeSheetSummaryResult(CONTRACT_ID, RANGE.start(), RANGE.end(),
                new BigDecimal("168"), Map.of());
    }

    private static Payroll calculatedPayroll(Long id) {
        PayrollLine line = new PayrollLine(PayrollLineType.BASE, "BASE", "Базовая оплата", Money.of(new BigDecimal("1000"), BYN));
        if (id == null) {
            Payroll payroll = Payroll.createDraft(CONTRACT_ID, EMPLOYEE_ID, RANGE, BYN);
            payroll.replaceLines(List.of(line), LocalDateTime.now(CLOCK));
            return payroll;
        }
        return Payroll.rehydrate(id, CONTRACT_ID, EMPLOYEE_ID, RANGE, BYN,
                PayrollStatus.CALCULATED, List.of(line), LocalDateTime.now(CLOCK), null, null, null);
    }

    @BeforeEach
    void setUp() {
        payrollCalculator = mock(PayrollCalculator.class);
        payrollRepository = mock(PayrollRepository.class);
        workNormRepository = mock(WorkNormRepository.class);
        bonusRuleRepository = mock(BonusRuleRepository.class);
        statutoryRateRepository = mock(StatutoryRateRepository.class);
        deductionRepository = mock(DeductionRepository.class);
        employerContributionRepository = mock(EmployerContributionRepository.class);
        timeSheetLookup = mock(TimeSheetLookup.class);
        employeeLookup = mock(EmployeeLookup.class);
        contractLookup = mock(EmploymentContractLookup.class);
        positionLookup = mock(PositionLookup.class);

        useCase = new CalculatePayrollUseCase(
                payrollCalculator, payrollRepository, workNormRepository, bonusRuleRepository,
                statutoryRateRepository, deductionRepository, employerContributionRepository,
                timeSheetLookup, employeeLookup, contractLookup, positionLookup, CLOCK);

        when(contractLookup.findById(CONTRACT_ID)).thenReturn(Optional.of(contract(PaymentSystem.MONTHLY_SALARY)));
        when(employeeLookup.findById(EMPLOYEE_ID)).thenReturn(Optional.of(employee()));
        when(timeSheetLookup.findByContractAndPeriod(eq(CONTRACT_ID), any(), any()))
                .thenReturn(Optional.of(timesheet()));
        when(workNormRepository.findByYearAndMonth(anyInt(), anyInt())).thenReturn(Optional.empty());
        when(bonusRuleRepository.findAllActiveByPositionOrContractOnDate(any(), any(), any()))
                .thenReturn(List.of());
        when(statutoryRateRepository.findActiveByCodeOnDate(any(), any()))
                .thenReturn(Optional.of(mock(StatutoryRate.class)));
        when(deductionRepository.findActiveByContractOnDate(anyLong(), any())).thenReturn(List.of());
        when(employerContributionRepository.findActiveOnDate(any())).thenReturn(List.of());
        when(payrollCalculator.calculate(any())).thenReturn(calculatedPayroll(null));
    }

    @Test
    void recalculation_UpdatesExistingPayroll_KeepsId() {
        Payroll existing = calculatedPayroll(99L);
        when(payrollRepository.findByContractIdAndPeriod(CONTRACT_ID, PERIOD))
                .thenReturn(Optional.of(existing));
        when(payrollRepository.save(any(Payroll.class))).thenAnswer(inv -> inv.getArgument(0));

        Payroll result = useCase.execute(new CalculatePayrollCommand(CONTRACT_ID, PERIOD));

        assertThat(result.getId()).isEqualTo(99L);
        assertThat(result.getStatus()).isEqualTo(PayrollStatus.CALCULATED);
        verify(payrollRepository).save(argThat(p -> Long.valueOf(99L).equals(p.getId())));
    }

    @Test
    void approvedPayroll_CannotBeRecalculated() {
        Payroll approved = Payroll.rehydrate(99L, CONTRACT_ID, EMPLOYEE_ID, RANGE, BYN,
                PayrollStatus.APPROVED, List.of(), LocalDateTime.now(CLOCK), LocalDateTime.now(CLOCK), 1L, null);
        when(payrollRepository.findByContractIdAndPeriod(CONTRACT_ID, PERIOD))
                .thenReturn(Optional.of(approved));

        assertThatThrownBy(() -> useCase.execute(new CalculatePayrollCommand(CONTRACT_ID, PERIOD)))
                .isInstanceOf(InvalidPayrollStatusException.class);

        verify(payrollCalculator, never()).calculate(any());
        verify(payrollRepository, never()).save(any());
    }

    @Test
    void newPayroll_IsSaved_WhenNoneExists() {
        when(payrollRepository.findByContractIdAndPeriod(CONTRACT_ID, PERIOD)).thenReturn(Optional.empty());
        when(payrollRepository.save(any(Payroll.class))).thenAnswer(inv -> inv.getArgument(0));

        useCase.execute(new CalculatePayrollCommand(CONTRACT_ID, PERIOD));

        verify(payrollRepository).save(argThat(p -> p.getId() == null));
    }

    @Test
    void piecework_PassesWorkVolumeToCalculator() {
        when(contractLookup.findById(CONTRACT_ID)).thenReturn(Optional.of(contract(PaymentSystem.PIECEWORK)));
        when(payrollRepository.findByContractIdAndPeriod(CONTRACT_ID, PERIOD)).thenReturn(Optional.empty());
        when(payrollRepository.save(any(Payroll.class))).thenAnswer(inv -> inv.getArgument(0));

        useCase.execute(new CalculatePayrollCommand(CONTRACT_ID, PERIOD, new BigDecimal("120"), null));

        ArgumentCaptor<PayrollInput> captor = ArgumentCaptor.forClass(PayrollInput.class);
        verify(payrollCalculator).calculate(captor.capture());
        assertThat(captor.getValue().volume()).isNotNull();
        assertThat(captor.getValue().volume().units()).isEqualByComparingTo("120");
    }

    @Test
    void commission_PassesSalesToCalculator() {
        when(contractLookup.findById(CONTRACT_ID)).thenReturn(Optional.of(contract(PaymentSystem.COMMISSION)));
        when(payrollRepository.findByContractIdAndPeriod(CONTRACT_ID, PERIOD)).thenReturn(Optional.empty());
        when(payrollRepository.save(any(Payroll.class))).thenAnswer(inv -> inv.getArgument(0));

        useCase.execute(new CalculatePayrollCommand(CONTRACT_ID, PERIOD, null, new BigDecimal("5000")));

        ArgumentCaptor<PayrollInput> captor = ArgumentCaptor.forClass(PayrollInput.class);
        verify(payrollCalculator).calculate(captor.capture());
        assertThat(captor.getValue().sales()).isNotNull();
        assertThat(captor.getValue().sales().salesAmount().amount()).isEqualByComparingTo("5000");
    }
}
