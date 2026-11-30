package com.example.backend.employee.infrastructure.persistence.model;

import com.example.backend.employee.domain.model.ContractType;
import com.example.backend.employee.domain.model.EmploymentType;
import com.example.backend.shared.model.PaymentSystem;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Table(
        name = "employment_contracts",
        indexes = {
                @Index(name = "idx_contracts_employee_id", columnList = "employee_id"),
                @Index(name = "idx_contracts_department_id", columnList = "department_id"),
                @Index(name = "idx_contracts_position_id", columnList = "position_id"),
                @Index(name = "idx_contracts_employee_main_job", columnList = "employee_id, is_main_job")
        }
)
public class EmploymentContractJpaEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "employee_id", nullable = false)
    private Long employeeId;

    @Column(name = "department_id")
    private Long departmentId;

    @Column(name = "position_id")
    private Long positionId;

    @Column(name = "contract_number", nullable = false, unique = true)
    private String contractNumber;

    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    @Column(name = "end_date")
    private LocalDate endDate;

    @Column(name = "termination_date")
    private LocalDate terminationDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "contract_type", nullable = false)
    private ContractType contractType;

    @Enumerated(EnumType.STRING)
    @Column(name = "employment_type", nullable = false)
    private EmploymentType employmentType;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_system", nullable = false)
    private PaymentSystem paymentSystem;

    @Column(name = "rate_amount", nullable = false)
    private BigDecimal rateAmount;

    @Column(name = "work_hours_per_week", nullable = false)
    private int workHoursPerWeek;

    @Column(name = "is_main_job", nullable = false)
    private boolean mainJob;
}
