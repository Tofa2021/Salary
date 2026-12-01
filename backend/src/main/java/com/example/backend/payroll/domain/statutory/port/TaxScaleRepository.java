package com.example.backend.payroll.domain.statutory.port;

import com.example.backend.payroll.domain.shared.model.DateRange;
import com.example.backend.payroll.domain.statutory.model.TaxScale;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;

import java.time.LocalDate;
import java.util.Optional;

public interface TaxScaleRepository {
    Optional<TaxScale> findActiveByCodeOnDate(String code, LocalDate date);

    boolean existsOverlapping(String code, DateRange period, Long excludeId);

    TaxScale save(TaxScale scale);

    void delete(TaxScale scale);

    Optional<TaxScale> findById(Long id);

    PageResult<TaxScale> findByCode(String code, PageRequest pageRequest);

    PageResult<TaxScale> findAll(PageRequest pageRequest);
}
