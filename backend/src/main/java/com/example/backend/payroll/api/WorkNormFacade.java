package com.example.backend.payroll.api;

import com.example.backend.payroll.api.dto.worknorm.UpsertWorkNormCommand;
import com.example.backend.payroll.api.dto.worknorm.WorkNormResult;

import java.util.List;

public interface WorkNormFacade {
    WorkNormResult upsert(UpsertWorkNormCommand command);

    List<WorkNormResult> getByYear(int year);

    List<WorkNormResult> upsertBatch(int year, List<UpsertWorkNormCommand> commands);

    WorkNormResult getByYearAndMonth(int year, int month);

    void delete(int year, int month);
}
