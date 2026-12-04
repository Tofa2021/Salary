package com.example.backend.payroll.infrastructure.web;

import com.example.backend.payroll.api.WorkNormFacade;
import com.example.backend.payroll.api.dto.worknorm.UpsertWorkNormCommand;
import com.example.backend.payroll.api.dto.worknorm.WorkNormResult;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/work-norms")
@RequiredArgsConstructor
public class WorkNormController {
    private final WorkNormFacade facade;

    @PutMapping("/{year}/{month}")
    @PreAuthorize("hasAuthority('rate.edit')")
    public WorkNormResult upsert(
            @PathVariable int year,
            @PathVariable int month,
            @RequestBody UpsertWorkNormCommand command
    ) {
        if (command.year() != year || command.month() != month) {
            throw new IllegalArgumentException("path year/month must match body");
        }
        return facade.upsert(command);
    }

    @GetMapping("/{year}")
    @PreAuthorize("hasAuthority('payroll.view')")
    public List<WorkNormResult> getByYear(@PathVariable int year) {
        return facade.getByYear(year);
    }

    @PutMapping("/{year}")
    @PreAuthorize("hasAuthority('rate.edit')")
    public List<WorkNormResult> upsertYear(
            @PathVariable int year,
            @RequestBody List<UpsertWorkNormCommand> commands
    ) {
        return facade.upsertBatch(year, commands);
    }

    @GetMapping("/{year}/{month}")
    @PreAuthorize("hasAuthority('payroll.view')")
    public WorkNormResult get(@PathVariable int year, @PathVariable int month) {
        return facade.getByYearAndMonth(year, month);
    }

    @DeleteMapping("/{year}/{month}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('rate.edit')")
    public void delete(@PathVariable int year, @PathVariable int month) {
        facade.delete(year, month);
    }
}
