package com.example.backend.payroll.domain.deduction.port;

import com.example.backend.payroll.domain.deduction.model.Deduction;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface DeductionRepository {
    List<Deduction> findActiveByContractOnDate(Long contractId, LocalDate date);

    Deduction save(Deduction deduction);

    void delete(Deduction deduction);

    Optional<Deduction> findById(Long id);

    PageResult<Deduction> findByContract(Long contractId, PageRequest pageRequest);

    PageResult<Deduction> findAll(PageRequest pageRequest);
}
