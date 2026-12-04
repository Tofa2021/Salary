package com.example.backend.payroll.infrastructure.persistence.core;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SpringDataPayrollRepository extends JpaRepository<PayrollJpaEntity, Long> {
    Optional<PayrollJpaEntity> findByEmployeeIdAndPeriodYearAndPeriodMonth(Long employeeId, int periodYear, int periodMonth);

    List<PayrollJpaEntity> findByPeriodYearAndPeriodMonth(int periodYear, int periodMonth);

    Optional<PayrollJpaEntity> findByContractIdAndPeriodYearAndPeriodMonth(Long contractId, int periodYear, int periodMonth);

    @Query("""
            SELECT p FROM PayrollJpaEntity p
            WHERE (p.periodYear * 12 + p.periodMonth) BETWEEN :fromIndex AND :toIndex
            """)
    List<PayrollJpaEntity> findAllBetween(@Param("fromIndex") int fromIndex, @Param("toIndex") int toIndex);
}
