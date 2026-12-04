package com.example.backend.employee.api;

import com.example.backend.employee.api.dto.EmploymentContractResult;

import java.util.List;
import java.util.Optional;

public interface EmploymentContractLookup {
    Optional<EmploymentContractResult> findById(Long id);

    boolean existsByPositionId(Long id);

    List<EmploymentContractResult> findAllByIds(List<Long> ids);
}
