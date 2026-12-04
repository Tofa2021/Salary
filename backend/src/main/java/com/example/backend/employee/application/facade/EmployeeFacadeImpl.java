package com.example.backend.employee.application.facade;

import com.example.backend.employee.api.EmployeeFacade;
import com.example.backend.employee.api.dto.CreateEmployeeCommand;
import com.example.backend.employee.api.dto.DismissCommand;
import com.example.backend.employee.api.dto.EmployeeResult;
import com.example.backend.employee.api.dto.UpdateEmployeeCommand;
import com.example.backend.employee.application.service.EmployeeQueryService;
import com.example.backend.employee.application.service.EmployeeService;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
@RequiredArgsConstructor
public class EmployeeFacadeImpl implements EmployeeFacade {
    private final EmployeeService employeeService;
    private final EmployeeQueryService employeeQueryService;

    @Override
    @Transactional
    public EmployeeResult create(CreateEmployeeCommand request) {
        return employeeService.create(request);
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeResult getById(Long id) {
        return employeeQueryService.getById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public EmployeeResult getByPersonnelNumber(String personnelNumber) {
        return employeeQueryService.getByPersonnelNumber(personnelNumber);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResult<EmployeeResult> getAll(PageRequest pageRequest) {
        return employeeQueryService.getAll(pageRequest);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResult<EmployeeResult> getByDepartment(Long departmentId, PageRequest pageRequest) {
        return employeeQueryService.getByDepartment(departmentId, pageRequest);
    }

    @Override
    @Transactional
    public EmployeeResult update(Long id, UpdateEmployeeCommand request) {
        return employeeService.update(id, request);
    }

    @Override
    @Transactional
    public EmployeeResult dismiss(Long id, DismissCommand request) {
        return employeeService.dismiss(id, request);
    }

    @Override
    @Transactional
    public EmployeeResult rehire(Long id, LocalDate newHireDate) {
        return employeeService.rehire(id, newHireDate);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        employeeService.delete(id);
    }
}
