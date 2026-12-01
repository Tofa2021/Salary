package com.example.backend.service.employmentcontract;

import com.example.backend.department.api.DepartmentLookup;
import com.example.backend.department.api.dto.DepartmentResult;
import com.example.backend.employee.api.dto.CreateEmploymentContractCommand;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.application.service.EmploymentContractService;
import com.example.backend.employee.domain.model.*;
import com.example.backend.employee.domain.policy.MainJobPolicy;
import com.example.backend.employee.domain.port.EmployeeRepository;
import com.example.backend.employee.domain.port.EmploymentContractRepository;
import com.example.backend.position.api.PositionLookup;
import com.example.backend.position.api.dto.PositionResult;
import com.example.backend.shared.model.PaymentSystem;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
abstract class DeductionBaseEmploymentContractServiceTest {
    protected static final LocalDate TODAY = LocalDate.of(2026, 6, 1);

    @Mock
    protected EmploymentContractRepository contractRepository;

    @Mock
    protected EmployeeRepository employeeRepository;

    @Mock
    protected DepartmentLookup departmentLookup;

    @Mock
    protected PositionLookup positionLookup;

    protected MainJobPolicy mainJobPolicy;
    protected Clock clock;
    protected EmploymentContractService contractService;

    @BeforeEach
    void setUpService() {
        mainJobPolicy = new MainJobPolicy();
        clock = Clock.fixed(Instant.parse("2026-06-01T00:00:00Z"), ZoneOffset.UTC);
        contractService = new EmploymentContractService(
                contractRepository,
                employeeRepository,
                departmentLookup,
                positionLookup,
                mainJobPolicy,
                clock
        );
        lenient().when(contractRepository.save(any(EmploymentContract.class)))
                .thenAnswer(inv -> {
                    EmploymentContract savedContract = inv.getArgument(0);
                    if (savedContract.getId() != null) {
                        return savedContract;
                    }
                    return EmploymentContract.rehydrate(
                            1L,
                            savedContract.getEmployeeId(),
                            savedContract.getDepartmentId(),
                            savedContract.getPositionId(),
                            savedContract.getContractNumber(),
                            savedContract.getStartDate(),
                            savedContract.getEndDate(),
                            savedContract.getTerminationDate(),
                            savedContract.getContractType(),
                            savedContract.getEmploymentType(),
                            savedContract.getPaymentSystem(),
                            savedContract.getRateAmount(),
                            savedContract.getWorkHoursPerWeek(),
                            savedContract.isMainJob()
                    );
                });
    }

    protected Employee employee(Long id, String personnelNumber) {
        return employee(id, personnelNumber, null);
    }

    protected Employee employee(Long id, String personnelNumber, LocalDate dismissalDate) {
        return Employee.rehydrate(
                id,
                personnelNumber,
                "Иванов", "Иван", "Иванович",
                null, null, null,
                LocalDate.of(1990, 1, 1),
                LocalDate.of(2026, 1, 1),
                dismissalDate,
                "ivan@gmail.com", "+375251231231",
                Gender.MALE,
                0, false
        );
    }

    protected EmploymentContract contract(Long id, Employee employee) {
        return EmploymentContract.rehydrate(
                id,
                employee.getId(),
                1L,
                1L,
                "C-" + id,
                LocalDate.of(2026, 1, 1),
                null,
                null,
                ContractType.INDEFINITE,
                EmploymentType.FULL_TIME,
                PaymentSystem.MONTHLY_SALARY,
                BigDecimal.valueOf(1000),
                40,
                true
        );
    }

    protected EmploymentContract fixedTermContract(Long id, Employee employee, LocalDate endDate) {
        return EmploymentContract.rehydrate(
                id,
                employee.getId(),
                1L,
                1L,
                "C-" + id,
                LocalDate.of(2026, 1, 1),
                endDate,
                null,
                ContractType.FIXED_TERM,
                EmploymentType.FULL_TIME,
                PaymentSystem.MONTHLY_SALARY,
                BigDecimal.valueOf(1000),
                40,
                true
        );
    }

    protected CreateEmploymentContractCommand createCommand(String number, String type, boolean mainJob) {
        return createCommand(
                number,
                type,
                LocalDate.of(2026, 1, 1),
                "FIXED_TERM".equals(type) || "CONTRACT".equals(type) ? LocalDate.of(2026, 12, 31) : null,
                mainJob
        );
    }

    protected CreateEmploymentContractCommand createCommand(
            String number,
            String type,
            LocalDate start,
            LocalDate end,
            boolean mainJob
    ) {
        return new CreateEmploymentContractCommand(
                1L,
                1L,
                1L,
                number,
                start,
                end,
                type,
                "FULL_TIME",
                PaymentSystem.MONTHLY_SALARY,
                BigDecimal.valueOf(1000),
                40,
                mainJob
        );
    }

    protected void stubCreateBase(Employee employee) {
        lenient().when(employeeRepository.findById(employee.getId())).thenReturn(Optional.of(employee));
        lenient().when(contractRepository.existsByContractNumber(any())).thenReturn(false);
        lenient().when(departmentLookup.findById(any())).thenReturn(Optional.of(new DepartmentResult(1L, "IT", "IT", null)));
        lenient().when(positionLookup.findById(any())).thenReturn(Optional.of(new PositionResult(1L, "", 1, new BigDecimal("1.00"), "")));
    }

    protected void stubMainJobCheck() {
        lenient().when(contractRepository.findOverlappingMainJobs(any(), any(), any(), any())).thenReturn(List.of());
    }

    protected void stubCreateSuccess(Employee employee) {
        stubCreateBase(employee);
        stubMainJobCheck();
    }

    protected void assertContractResult(EmploymentContractResult result, EmploymentContract expected) {
        assertThat(result.id()).isEqualTo(expected.getId());
        assertThat(result.departmentId()).isEqualTo(expected.getDepartmentId());
        assertThat(result.positionId()).isEqualTo(expected.getPositionId());
        assertThat(result.contractNumber()).isEqualTo(expected.getContractNumber());
        assertThat(result.startDate()).isEqualTo(expected.getStartDate());
        assertThat(result.endDate()).isEqualTo(expected.getEndDate());
        assertThat(result.terminationDate()).isEqualTo(expected.getTerminationDate());
        assertThat(result.contractType()).isEqualTo(expected.getContractType());
        assertThat(result.employmentType()).isEqualTo(expected.getEmploymentType());
        assertThat(result.rateAmount()).isEqualByComparingTo(expected.getRateAmount());
        assertThat(result.workHoursPerWeek()).isEqualTo(expected.getWorkHoursPerWeek());
        assertThat(result.mainJob()).isEqualTo(expected.isMainJob());
    }
}
