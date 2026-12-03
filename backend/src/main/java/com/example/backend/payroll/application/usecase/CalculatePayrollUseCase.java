package com.example.backend.payroll.application.usecase;

import com.example.backend.employee.api.EmployeeLookup;
import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.employee.api.dto.EmployeeResult;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.payroll.api.dto.payroll.CalculatePayrollCommand;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.port.BonusRuleRepository;
import com.example.backend.payroll.domain.base.model.SalesSummary;
import com.example.backend.payroll.domain.base.model.WorkNorm;
import com.example.backend.payroll.domain.base.model.WorkVolumeSummary;
import com.example.backend.payroll.domain.base.port.WorkNormRepository;
import com.example.backend.payroll.domain.core.exception.InvalidPayrollStatusException;
import com.example.backend.payroll.domain.core.exception.PayrollCalculationException;
import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollInput;
import com.example.backend.payroll.domain.core.model.PayrollStatus;
import com.example.backend.payroll.domain.core.port.PayrollRepository;
import com.example.backend.payroll.domain.core.service.PayrollCalculator;
import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.deduction.port.DeductionRepository;
import com.example.backend.payroll.domain.employer.model.EmployerContribution;
import com.example.backend.payroll.domain.employer.port.EmployerContributionRepository;
import com.example.backend.payroll.domain.shared.model.HoursSummary;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.SurchargeHourType;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.model.TaxReliefInput;
import com.example.backend.payroll.domain.statutory.model.TaxScale;
import com.example.backend.payroll.domain.statutory.port.StatutoryRateRepository;
import com.example.backend.position.api.PositionLookup;
import com.example.backend.position.api.dto.PositionResult;
import com.example.backend.timesheet.api.TimeSheetLookup;
import com.example.backend.timesheet.api.dto.TimeSheetSummaryResult;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.Currency;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RequiredArgsConstructor
public class CalculatePayrollUseCase {
    private static final Currency DEFAULT_CURRENCY = Currency.getInstance("BYN");

    private final PayrollCalculator payrollCalculator;
    private final PayrollRepository payrollRepository;
    private final WorkNormRepository workNormRepository;
    private final BonusRuleRepository bonusRuleRepository;
    private final StatutoryRateRepository statutoryRateRepository;
    private final DeductionRepository deductionRepository;
    private final EmployerContributionRepository employerContributionRepository;
    private final TimeSheetLookup timeSheetLookup;
    private final EmployeeLookup employeeLookup;
    private final EmploymentContractLookup contractLookup;
    private final PositionLookup positionLookup;
    private final Clock clock;

    public Payroll execute(CalculatePayrollCommand command) {
        if (command == null || command.contractId() == null || command.period() == null) {
            throw new PayrollCalculationException("contractId and period are required");
        }

        EmploymentContractResult contract = contractLookup.findById(command.contractId())
                .orElseThrow(() -> new PayrollCalculationException("contract not found: " + command.contractId()));

        EmployeeResult employee = employeeLookup.findById(contract.employeeId())
                .orElseThrow(() -> new PayrollCalculationException("employee not found: " + contract.employeeId()));

        BigDecimal tariffCoefficient = contract.positionId() != null
                ? positionLookup.findById(contract.positionId())
                  .map(PositionResult::tariffCoefficient)
                  .orElse(BigDecimal.ONE)
                : BigDecimal.ONE;

        HoursSummary hours = timeSheetLookup
                .findByContractAndPeriod(contract.id(), command.period().start(), command.period().end())
                .map(this::toHoursSummary)
                .orElseThrow(() -> new PayrollCalculationException("timesheet not found for contract " + contract.id()));

        BigDecimal normHours = resolveNormHours(command, contract);

        Optional<Payroll> existing = payrollRepository.findByContractIdAndPeriod(contract.id(), command.period());
        if (existing.isPresent()) {
            PayrollStatus status = existing.get().getStatus();
            if (status == PayrollStatus.APPROVED || status == PayrollStatus.PAID || status == PayrollStatus.CANCELLED) {
                throw new InvalidPayrollStatusException(existing.get().getId(), status, PayrollStatus.CALCULATED);
            }
        }

        List<BonusRule> bonusRules = bonusRuleRepository
                .findAllActiveByPositionOrContractOnDate(contract.positionId(), contract.id(), command.period().end());

        TaxScale incomeTaxScale = null;
        StatutoryRate incomeTaxRate = statutoryRateRepository
                .findActiveByCodeOnDate("INCOME_TAX", command.period().end())
                .orElseThrow(() -> new PayrollCalculationException("income tax rate not found"));

        StatutoryRate socialRate = statutoryRateRepository
                .findActiveByCodeOnDate("SOCIAL_EMPLOYEE", command.period().end())
                .orElseThrow(() -> new PayrollCalculationException("social rate not found"));

        List<Deduction> deductions = deductionRepository
                .findActiveByContractOnDate(contract.id(), command.period().end());

        List<EmployerContribution> employerContributions = employerContributionRepository
                .findActiveOnDate(command.period().end());

        Money rateAmount = contract.rateAmount() != null
                ? Money.of(contract.rateAmount(), DEFAULT_CURRENCY)
                : Money.zero(DEFAULT_CURRENCY);

        PayrollInput input = new PayrollInput(
                contract.id(),
                contract.employeeId(),
                DEFAULT_CURRENCY,
                contract.paymentSystem(),
                rateAmount,
                tariffCoefficient,
                incomeTaxScale,
                command.period(),
                hours,
                normHours,
                buildWorkVolume(command, contract),
                buildSales(command, contract),
                bonusRules,
                incomeTaxRate,
                socialRate,
                buildTaxReliefInput(employee.dependentChildrenCount()),
                deductions,
                employerContributions,
                clock
        );

        Payroll calculated = payrollCalculator.calculate(input);
        if (existing.isPresent()) {
            Payroll current = existing.get();
            current.replaceLines(calculated.getLines(), calculated.getCalculatedAt());
            return payrollRepository.save(current);
        }
        return payrollRepository.save(calculated);
    }

    private HoursSummary toHoursSummary(TimeSheetSummaryResult result) {
        return new HoursSummary(result.totalWorkedHours(), result.surchargeHours().entrySet().stream()
                .collect(Collectors.toMap(entry -> SurchargeHourType.valueOf(entry.getKey()), Map.Entry::getValue)));
    }

    private BigDecimal resolveNormHours(CalculatePayrollCommand command, EmploymentContractResult contract) {
        if (contract.workHoursPerWeek() <= 0) {
            return BigDecimal.ZERO;
        }

        BigDecimal baseMonthNorm = workNormRepository
                .findByYearAndMonth(command.period().year(), command.period().month())
                .map(WorkNorm::normHours)
                .orElse(null);

        if (baseMonthNorm == null) {
            return null;
        }

        BigDecimal scaledByWeeklyHours = baseMonthNorm
                .multiply(BigDecimal.valueOf(contract.workHoursPerWeek()))
                .divide(BigDecimal.valueOf(40), 2, RoundingMode.HALF_UP);

        LocalDate periodStart = command.period().start();
        LocalDate periodEnd = command.period().end();
        LocalDate effectiveEnd = contract.terminationDate() != null
                ? contract.terminationDate()
                : contract.endDate();

        LocalDate activeStart = (contract.startDate() != null && contract.startDate().isAfter(periodStart))
                ? contract.startDate()
                : periodStart;
        LocalDate activeEnd = (effectiveEnd != null && effectiveEnd.isBefore(periodEnd))
                ? effectiveEnd
                : periodEnd;

        if (activeStart.isAfter(activeEnd)) {
            return BigDecimal.ZERO;
        }

        long totalWeekdays = countWeekdays(periodStart, periodEnd);
        long activeWeekdays = countWeekdays(activeStart, activeEnd);

        if (totalWeekdays == 0 || activeWeekdays == totalWeekdays) {
            return scaledByWeeklyHours;
        }

        return scaledByWeeklyHours
                .multiply(BigDecimal.valueOf(activeWeekdays))
                .divide(BigDecimal.valueOf(totalWeekdays), 2, RoundingMode.HALF_UP);
    }

    private long countWeekdays(LocalDate start, LocalDate end) {
        return start.datesUntil(end.plusDays(1))
                .filter(date -> {
                    DayOfWeek dow = date.getDayOfWeek();
                    return dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY;
                })
                .count();
    }

    private TaxReliefInput buildTaxReliefInput(
            int childrenCount
    ) {
        Money zero = Money.zero(DEFAULT_CURRENCY);
        return new TaxReliefInput(
                Money.of(216, DEFAULT_CURRENCY),
                Money.of(1308, DEFAULT_CURRENCY),
                false,
                Math.max(0, childrenCount),
                Money.of(120, DEFAULT_CURRENCY),
                zero
        );
    }

    private WorkVolumeSummary buildWorkVolume(CalculatePayrollCommand command, EmploymentContractResult contract) {
        if (command.unitsProduced() == null) {
            return null;
        }
        return new WorkVolumeSummary(contract.id(), command.period().dateRange(), command.unitsProduced());
    }

    private SalesSummary buildSales(CalculatePayrollCommand command, EmploymentContractResult contract) {
        if (command.salesAmount() == null) {
            return null;
        }
        return new SalesSummary(contract.id(), command.period().dateRange(), Money.of(command.salesAmount(), DEFAULT_CURRENCY));
    }
}
