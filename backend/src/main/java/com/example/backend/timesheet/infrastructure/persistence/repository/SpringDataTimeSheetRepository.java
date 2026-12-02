package com.example.backend.timesheet.infrastructure.persistence.repository;

import com.example.backend.timesheet.infrastructure.persistence.entity.TimeSheetJpaEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface SpringDataTimeSheetRepository extends JpaRepository<TimeSheetJpaEntity, Long> {

    @Query("""
            SELECT t FROM TimeSheetJpaEntity t
            JOIN EmploymentContractJpaEntity c ON c.id = t.contractId
            WHERE c.employeeId = :employeeId
            """)
    Page<TimeSheetJpaEntity> findByEmployeeId(@Param("employeeId") Long employeeId, Pageable pageable);

    Page<TimeSheetJpaEntity> findByPeriodStartGreaterThanEqualAndPeriodEndLessThanEqual(
            LocalDate periodStart,
            LocalDate periodEnd,
            Pageable pageable
    );

    @Query("""
            SELECT t FROM TimeSheetJpaEntity t
            JOIN EmploymentContractJpaEntity c ON c.id = t.contractId
            WHERE c.employeeId = :employeeId
              AND t.periodStart <= :end
              AND t.periodEnd >= :start
            """)
    Optional<TimeSheetJpaEntity> findByEmployeeIdAndPeriod(
            @Param("employeeId") Long employeeId,
            @Param("start") LocalDate start,
            @Param("end") LocalDate end
    );

    @Query("""
            SELECT t FROM TimeSheetJpaEntity t
            WHERE t.periodStart <= :end
              AND t.periodEnd >= :start
            """)
    List<TimeSheetJpaEntity> findAllByPeriod(@Param("start") LocalDate start, @Param("end") LocalDate end);

    @Query("""
            SELECT COUNT(t) > 0 FROM TimeSheetJpaEntity t
            WHERE t.contractId = :contractId
              AND t.periodStart <= :end
              AND t.periodEnd >= :start
            """)
    boolean existsOverlapping(Long contractId, LocalDate start, LocalDate end);

    Page<TimeSheetJpaEntity> findByContractId(Long contractId, Pageable pageable);

    @Query("""
            SELECT t FROM TimeSheetJpaEntity t
            WHERE t.contractId = :contractId
              AND t.periodStart <= :end
              AND t.periodEnd >= :start
            """)
    Optional<TimeSheetJpaEntity> findByContractIdAndPeriod(Long contractId, LocalDate start, LocalDate end);
}
