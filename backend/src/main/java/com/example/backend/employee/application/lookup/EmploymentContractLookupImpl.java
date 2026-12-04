package com.example.backend.employee.application.lookup;

import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.employee.api.dto.EmploymentContractResult;
import com.example.backend.employee.application.service.EmploymentContractService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class EmploymentContractLookupImpl implements EmploymentContractLookup {
    private final EmploymentContractService employmentContractService;

    @Override
    @Transactional(readOnly = true)
    public Optional<EmploymentContractResult> findById(Long id) {
        return employmentContractService.findByIdOptional(id);
    }

    @Override
    @Transactional(readOnly = true)
    public List<EmploymentContractResult> findAllByIds(List<Long> ids) {
        return employmentContractService.findAllByIds(ids);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean existsByPositionId(Long id) {
        return employmentContractService.existsByPositionId(id);
    }
}
