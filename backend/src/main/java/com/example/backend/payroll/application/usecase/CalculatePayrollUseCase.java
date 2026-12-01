package com.example.backend.payroll.application.usecase;

import com.example.backend.employee.api.EmployeeLookup;
import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.payroll.api.dto.payroll.CalculatePayrollCommand;
import com.example.backend.payroll.domain.accrual.model.BonusRule;
import com.example.backend.payroll.domain.accrual.port.BonusRuleRepository;
import com.example.backend.payroll.domain.base.model.WorkNorm;
import com.example.backend.payroll.domain.base.port.WorkNormRepository;
import com.example.backend.payroll.domain.core.exception.PayrollCalculationException;
import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollInput;
import com.example.backend.payroll.domain.core.port.PayrollRepository;
import com.example.backend.payroll.domain.core.service.PayrollCalculator;
import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.payroll.domain.deduction.port.DeductionRepository;
import com.example.backend.payroll.domain.employer.model.EmployerContribution;
import com.example.backend.payroll.domain.employer.port.EmployerContributionRepository;
import com.example.backend.payroll.domain.shared.model.HourType;
import com.example.backend.payroll.domain.shared.model.HoursSummary;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.statutory.model.StatutoryRate;
import com.example.backend.payroll.domain.statutory.model.TaxScale;
import com.example.backend.payroll.domain.statutory.port.StatutoryRateRepository;
import com.example.backend.position.api.PositionLookup;
import com.example.backend.position.api.dto.PositionResult;
import com.example.backend.timesheet.api.TimeSheetLookup;
import com.example.backend.timesheet.api.dto.TimeSheetSummaryResult;
import com.example.backend.timesheet.domain.model.TimeSheetEntryType;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.util.Currency;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@RequiredArgsConstructor
public class CalculatePayrollUseCase {
    private static final Currency DEFAULT_CURRENCY = Currency.getInstance("RUB");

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

        employeeLookup.findById(contract.employeeId())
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

        BigDecimal normHours = workNormRepository
                .findByYearAndMonth(command.period().year(), command.period().month())
                .map(WorkNorm::normHours)
                .orElse(null);

        List<BonusRule> bonusRules = bonusRuleRepository
                .findAllActiveByPositionOrContractOnDate(contract.positionId(), contract.id(), LocalDate.now(clock));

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
                null,
                null,
                bonusRules,
                incomeTaxRate,
                socialRate,
                deductions,
                employerContributions,
                clock
        );

        Payroll payroll = payrollCalculator.calculate(input);
        return payrollRepository.save(payroll);
    }

    private HoursSummary toHoursSummary(TimeSheetSummaryResult result) {
        Map<String, BigDecimal> raw = result.hoursByType() != null
                ? result.hoursByType()
                : Map.of();

        Map<HourType, BigDecimal> mapped = new EnumMap<>(HourType.class);
        mapped.put(HourType.REGULAR, valueOrZero(raw.get(TimeSheetEntryType.REGULAR.name())));
        mapped.put(HourType.OVERTIME, valueOrZero(raw.get(TimeSheetEntryType.OVERTIME.name())));
        mapped.put(HourType.NIGHT, valueOrZero(raw.get(TimeSheetEntryType.NIGHT.name())));
        mapped.put(HourType.HOLIDAY, valueOrZero(raw.get(TimeSheetEntryType.HOLIDAY.name())));
        return HoursSummary.of(mapped);
    }

    private BigDecimal valueOrZero(BigDecimal value) {
        return value != null ? value : BigDecimal.ZERO;
    }
}
