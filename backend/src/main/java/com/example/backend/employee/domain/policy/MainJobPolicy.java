package com.example.backend.employee.domain.policy;

import com.example.backend.employee.domain.exception.employmentcontract.MainJobAlreadyExistsException;
import com.example.backend.employee.domain.model.EmploymentContract;

import java.time.LocalDate;
import java.util.List;
import java.util.Objects;

public class MainJobPolicy {

    public void ensureNoOverlappingMainJob(
            EmploymentContract candidate,
            LocalDate newStartDate,
            LocalDate newEndDate,
            boolean willBeMainJob,
            List<EmploymentContract> existingMainContracts
    ) {
        if (!willBeMainJob) {
            return;
        }

        for (EmploymentContract existing : existingMainContracts) {
            if (candidate.getId() != null && Objects.equals(candidate.getId(), existing.getId())) {
                continue;
            }
            if (isOverlapping(newStartDate, newEndDate, existing.getStartDate(), existing.getEffectiveEndDate())) {
                throw new MainJobAlreadyExistsException(existing.getEmployeeId(), existing.getId());
            }
        }
    }

    private boolean isOverlapping(LocalDate start1, LocalDate end1, LocalDate start2, LocalDate end2) {
        boolean start1BeforeOrOnEnd2 = (end2 == null) || !start1.isAfter(end2);
        boolean end1AfterOrOnStart2 = (end1 == null) || !end1.isBefore(start2);
        return start1BeforeOrOnEnd2 && end1AfterOrOnStart2;
    }
}
