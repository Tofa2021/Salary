package com.example.backend.timesheet.infrastructure.config;

import com.example.backend.employee.api.EmploymentContractLookup;
import com.example.backend.timesheet.application.service.TimeSheetService;
import com.example.backend.timesheet.domain.port.TimeSheetRepository;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;

@Configuration
public class TimeSheetModuleConfig {
    @Bean
    public TimeSheetService timeSheetService(
            TimeSheetRepository timeSheetRepository,
            EmploymentContractLookup employmentContractLookup,
            Clock clock
    ) {
        return new TimeSheetService(timeSheetRepository, employmentContractLookup, clock);
    }
}
