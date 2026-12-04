package com.example.backend.payroll.application.service;

import com.example.backend.payroll.api.dto.worknorm.UpsertWorkNormCommand;
import com.example.backend.payroll.api.dto.worknorm.WorkNormResult;
import com.example.backend.payroll.domain.base.exception.WorkNormNotFoundException;
import com.example.backend.payroll.domain.base.model.WorkNorm;
import com.example.backend.payroll.domain.base.port.WorkNormRepository;
import lombok.RequiredArgsConstructor;

import java.util.Comparator;
import java.util.List;

@RequiredArgsConstructor
public class WorkNormService {
    private final WorkNormRepository workNormRepository;

    public WorkNormResult upsert(UpsertWorkNormCommand command) {
        WorkNorm norm = new WorkNorm(command.year(), command.month(), command.normHours());
        return toResult(workNormRepository.save(norm));
    }

    public List<WorkNormResult> getByYear(int year) {
        return workNormRepository.findAllByYear(year).stream()
                .sorted(Comparator.comparingInt(WorkNorm::month))
                .map(this::toResult)
                .toList();
    }

    public List<WorkNormResult> upsertBatch(int year, List<UpsertWorkNormCommand> commands) {
        return commands.stream()
                .map(cmd -> {
                    if (cmd.year() != year) {
                        throw new IllegalArgumentException("command year must match path year");
                    }
                    WorkNorm norm = new WorkNorm(cmd.year(), cmd.month(), cmd.normHours());
                    return toResult(workNormRepository.save(norm));
                })
                .toList();
    }

    public WorkNormResult getByYearAndMonth(int year, int month) {
        return workNormRepository.findByYearAndMonth(year, month)
                .map(this::toResult)
                .orElseThrow(() -> new WorkNormNotFoundException(year, month));
    }

    public void delete(int year, int month) {
        WorkNorm norm = workNormRepository.findByYearAndMonth(year, month)
                .orElseThrow(() -> new WorkNormNotFoundException(year, month));
        workNormRepository.delete(norm);
    }

    private WorkNormResult toResult(WorkNorm norm) {
        return new WorkNormResult(norm.year(), norm.month(), norm.normHours());
    }
}
