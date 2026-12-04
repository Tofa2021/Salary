package com.example.backend.payroll.application.service;

import com.example.backend.department.api.DepartmentLookup;
import com.example.backend.employee.api.EmployeeLookup;
import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.payroll.api.dto.analytics.*;
import com.example.backend.payroll.domain.core.model.Payroll;
import com.example.backend.payroll.domain.core.model.PayrollStatus;
import com.example.backend.payroll.domain.core.port.PayrollRepository;
import com.example.backend.payroll.domain.shared.model.Money;
import com.example.backend.payroll.domain.shared.model.Period;
import com.example.backend.position.api.PositionLookup;
import lombok.RequiredArgsConstructor;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@RequiredArgsConstructor
public class AnalyticsService {
    private static final int MAX_MONTHS = 36;
    private static final Long NO_GROUP_ID = -1L;
    private static final String NO_GROUP_NAME = "Без подразделения";
    private static final String NO_POSITION_NAME = "Без должности";

    private static final Set<PayrollStatus> COUNTED_STATUSES = Set.of(
            PayrollStatus.CALCULATED,
            PayrollStatus.APPROVED,
            PayrollStatus.PAID
    );

    private final PayrollRepository payrollRepository;
    private final EmploymentContractLookup contractLookup;
    private final EmployeeLookup employeeLookup;
    private final DepartmentLookup departmentLookup;
    private final PositionLookup positionLookup;

    private static YearMonth monthOf(Payroll payroll) {
        return YearMonth.of(
                payroll.getPeriod().start().getYear(),
                payroll.getPeriod().start().getMonthValue()
        );
    }

    private static String nullToEmpty(String value) {
        return value == null ? "" : value;
    }

    public AnalyticsOverviewResult getOverview(
            YearMonth from,
            YearMonth to,
            Long departmentId,
            Long positionId
    ) {
        if (from == null || to == null) {
            throw new IllegalArgumentException("from and to are required");
        }
        if (to.isBefore(from)) {
            throw new IllegalArgumentException("'to' cannot be before 'from'");
        }
        long months = ChronoUnit.MONTHS.between(from, to) + 1;
        if (months > MAX_MONTHS) {
            throw new IllegalArgumentException("period cannot exceed " + MAX_MONTHS + " months");
        }

        List<Payroll> allPayrolls = loadCountedPayrolls(from, to);
        Map<Long, EmploymentContractResult> contracts = loadContracts(allPayrolls);
        List<Payroll> payrolls = allPayrolls.stream()
                .filter(p -> matches(p, contracts, departmentId, positionId))
                .toList();

        List<TrendPointResult> trend = buildTrend(from, to, payrolls);
        List<BreakdownResult> byDepartment = buildBreakdown(payrolls, contracts, true);
        List<BreakdownResult> byPosition = buildBreakdown(payrolls, contracts, false);
        List<TopEmployeeResult> topEmployees = buildTopEmployees(payrolls, contracts);

        Totals current = totals(payrolls);
        YearMonth previousTo = from.minusMonths(1);
        YearMonth previousFrom = previousTo.minusMonths(months - 1);
        List<Payroll> previousAll = loadCountedPayrolls(previousFrom, previousTo);
        Map<Long, EmploymentContractResult> previousContracts =
                new HashMap<>(contracts);
        previousContracts.putAll(loadContracts(previousAll));
        Totals previous = totals(previousAll.stream()
                .filter(p -> matches(p, previousContracts, departmentId, positionId))
                .toList());

        KpiSummary kpi = new KpiSummary(
                current.gross(),
                current.net(),
                current.withholdings(),
                current.employerCost(),
                current.headcount(),
                averageNetSalary(current),
                changePercent(previous.gross(), current.gross()),
                changePercent(previous.net(), current.net())
        );

        return new AnalyticsOverviewResult(kpi, trend, byDepartment, byPosition, topEmployees);
    }

    private List<Payroll> loadCountedPayrolls(YearMonth from, YearMonth to) {
        return payrollRepository
                .findAllBetween(Period.of(from.getYear(), from.getMonthValue()), Period.of(to.getYear(), to.getMonthValue()))
                .stream()
                .filter(p -> p.getStatus() != null && COUNTED_STATUSES.contains(p.getStatus()))
                .toList();
    }

    private Map<Long, EmploymentContractResult> loadContracts(List<Payroll> payrolls) {
        List<Long> contractIds = payrolls.stream()
                .map(Payroll::getContractId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        if (contractIds.isEmpty()) {
            return Map.of();
        }
        return contractLookup.findAllByIds(contractIds).stream()
                .collect(Collectors.toMap(EmploymentContractResult::id, Function.identity(), (a, b) -> a));
    }

    private boolean matches(
            Payroll payroll,
            Map<Long, EmploymentContractResult> contracts,
            Long departmentId,
            Long positionId
    ) {
        if (departmentId == null && positionId == null) {
            return true;
        }
        EmploymentContractResult contract = contracts.get(payroll.getContractId());
        if (contract == null) {
            return false;
        }
        if (departmentId != null && !departmentId.equals(contract.departmentId())) {
            return false;
        }
        return positionId == null || positionId.equals(contract.positionId());
    }

    private List<TrendPointResult> buildTrend(YearMonth from, YearMonth to, List<Payroll> payrolls) {
        Map<YearMonth, List<Payroll>> byMonth = payrolls.stream()
                .collect(Collectors.groupingBy(AnalyticsService::monthOf));

        List<TrendPointResult> trend = new ArrayList<>();
        for (YearMonth month = from; !month.isAfter(to); month = month.plusMonths(1)) {
            List<Payroll> monthPayrolls = byMonth.getOrDefault(month, List.of());
            trend.add(new TrendPointResult(
                    month.getYear(),
                    month.getMonthValue(),
                    sum(monthPayrolls, Payroll::getGross),
                    sum(monthPayrolls, Payroll::getNet),
                    sum(monthPayrolls, Payroll::getWithholdings),
                    sum(monthPayrolls, Payroll::getEmployerCost),
                    monthPayrolls.stream().map(Payroll::getEmployeeId).filter(Objects::nonNull).distinct().count()
            ));
        }
        return List.copyOf(trend);
    }

    private List<BreakdownResult> buildBreakdown(
            List<Payroll> payrolls,
            Map<Long, EmploymentContractResult> contracts,
            boolean byDepartment
    ) {
        Map<Long, List<Payroll>> grouped = new HashMap<>();
        for (Payroll payroll : payrolls) {
            EmploymentContractResult contract = contracts.get(payroll.getContractId());
            Long key;
            if (contract == null) {
                key = NO_GROUP_ID;
            } else {
                key = byDepartment ? contract.departmentId() : contract.positionId();
                if (key == null) {
                    key = NO_GROUP_ID;
                }
            }
            grouped.computeIfAbsent(key, k -> new ArrayList<>()).add(payroll);
        }

        List<BreakdownResult> result = new ArrayList<>();
        for (Map.Entry<Long, List<Payroll>> entry : grouped.entrySet()) {
            List<Payroll> group = entry.getValue();
            Totals totals = totals(group);
            result.add(new BreakdownResult(
                    entry.getKey(),
                    groupName(entry.getKey(), byDepartment),
                    totals.gross(),
                    totals.net(),
                    totals.withholdings(),
                    totals.headcount(),
                    averageNetSalary(totals)
            ));
        }
        result.sort((a, b) -> b.gross().compareTo(a.gross()));
        return List.copyOf(result);
    }

    private String groupName(Long id, boolean byDepartment) {
        if (NO_GROUP_ID.equals(id)) {
            return byDepartment ? NO_GROUP_NAME : NO_POSITION_NAME;
        }
        if (byDepartment) {
            return departmentLookup.findById(id)
                    .map(department -> department.name())
                    .orElse("Подразделение не найдено");
        }
        return positionLookup.findById(id)
                .map(position -> position.name())
                .orElse("Должность не найдена");
    }

    private List<TopEmployeeResult> buildTopEmployees(
            List<Payroll> payrolls,
            Map<Long, EmploymentContractResult> contracts
    ) {
        Map<Long, List<Payroll>> byEmployee = payrolls.stream()
                .filter(p -> p.getEmployeeId() != null)
                .collect(Collectors.groupingBy(Payroll::getEmployeeId));

        return byEmployee.entrySet().stream()
                .map(entry -> {
                    Long employeeId = entry.getKey();
                    Totals totals = totals(entry.getValue());
                    var employee = employeeLookup.findById(employeeId).orElse(null);
                    String fullName = employee == null
                            ? "Сотрудник не найден"
                            : String.join(" ",
                            nullToEmpty(employee.surname()),
                            nullToEmpty(employee.name()),
                            nullToEmpty(employee.middleName())).trim();
                    String departmentName = departmentNameForEmployee(employeeId, contracts);
                    return new TopEmployeeResult(
                            employeeId,
                            fullName,
                            employee == null ? null : employee.personnelNumber(),
                            departmentName,
                            totals.gross(),
                            totals.net()
                    );
                })
                .sorted((a, b) -> b.gross().compareTo(a.gross()))
                .limit(10)
                .toList();
    }

    private String departmentNameForEmployee(Long employeeId, Map<Long, EmploymentContractResult> contracts) {
        return contracts.values().stream()
                .filter(contract -> employeeId.equals(contract.employeeId()))
                .map(EmploymentContractResult::departmentId)
                .filter(Objects::nonNull)
                .findFirst()
                .flatMap(departmentLookup::findById)
                .map(department -> department.name())
                .orElse(null);
    }

    private Totals totals(List<Payroll> payrolls) {
        return new Totals(
                sum(payrolls, Payroll::getGross),
                sum(payrolls, Payroll::getNet),
                sum(payrolls, Payroll::getWithholdings),
                sum(payrolls, Payroll::getEmployerCost),
                payrolls.stream().map(Payroll::getEmployeeId).filter(Objects::nonNull).distinct().count()
        );
    }

    private BigDecimal sum(List<Payroll> payrolls, Function<Payroll, Money> extractor) {
        return payrolls.stream()
                .map(extractor)
                .filter(Objects::nonNull)
                .map(Money::amount)
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal averageNetSalary(Totals totals) {
        if (totals.headcount() == 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return totals.net()
                .divide(BigDecimal.valueOf(totals.headcount()), 2, RoundingMode.HALF_UP);
    }

    private BigDecimal changePercent(BigDecimal previous, BigDecimal current) {
        if (previous == null || current == null || previous.compareTo(BigDecimal.ZERO) == 0) {
            return null;
        }
        return current.subtract(previous)
                .multiply(BigDecimal.valueOf(100))
                .divide(previous, 1, RoundingMode.HALF_UP);
    }

    private record Totals(BigDecimal gross, BigDecimal net, BigDecimal withholdings, BigDecimal employerCost,
                          long headcount) {
    }
}
