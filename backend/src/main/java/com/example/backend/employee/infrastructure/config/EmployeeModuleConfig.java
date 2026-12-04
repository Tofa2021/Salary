package com.example.backend.employee.infrastructure.config;

import com.example.backend.department.api.DepartmentLookup;
import com.example.backend.employee.application.service.EmployeeQueryService;
import com.example.backend.employee.application.service.EmployeeService;
import com.example.backend.employee.application.service.EmploymentContractService;
import com.example.backend.employee.domain.policy.MainJobPolicy;
import com.example.backend.employee.domain.port.EmployeeRepository;
import com.example.backend.employee.domain.port.EmploymentContractRepository;
import com.example.backend.position.api.PositionLookup;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class EmployeeModuleConfig {

    @Bean
    public EmployeeService employeeService(
            EmployeeRepository employeeRepository,
            EmploymentContractRepository employmentContractRepository
    ) {
        return new EmployeeService(employeeRepository, employmentContractRepository);
    }

    @Bean
    public EmployeeQueryService employeeQueryService(EmployeeRepository employeeRepository) {
        return new EmployeeQueryService(employeeRepository);
    }

    @Bean
    public EmploymentContractService employmentContractService(
            EmploymentContractRepository employmentContractRepository,
            EmployeeRepository employeeRepository,
            DepartmentLookup departmentLookup,
            PositionLookup positionLookup,
            MainJobPolicy mainJobPolicy,
            Clock clock
    ) {
        return new EmploymentContractService(employmentContractRepository, employeeRepository, departmentLookup, positionLookup, mainJobPolicy, clock);
    }

    @Bean
    public MainJobPolicy mainJobPolicy() {
        return new MainJobPolicy();
    }
}
