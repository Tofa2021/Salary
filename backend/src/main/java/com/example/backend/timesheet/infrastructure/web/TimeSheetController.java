package com.example.backend.timesheet.infrastructure.web;

import com.example.backend.auth.api.CurrentUser;
import com.example.backend.shared.pagination.PageRequest;
import com.example.backend.shared.pagination.PageResult;
import com.example.backend.timesheet.api.TimeSheetFacade;
import com.example.backend.timesheet.api.dto.CreateTimeSheetCommand;
import com.example.backend.timesheet.api.dto.TimeSheetEntryCommand;
import com.example.backend.timesheet.api.dto.TimeSheetResult;
import com.example.backend.timesheet.api.dto.TimeSheetSummaryResult;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/timesheets")
@RequiredArgsConstructor
public class TimeSheetController {
    private final TimeSheetFacade timeSheetFacade;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAuthority('timesheet.edit')")
    public TimeSheetResult create(@RequestBody CreateTimeSheetCommand command) {
        return timeSheetFacade.create(command);
    }

    @GetMapping("/{id}")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.view')")
    public TimeSheetResult getById(@PathVariable Long id) {
        return timeSheetFacade.getById(id);
    }

    @GetMapping("/by-contract/{contractId}")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.view')")
    public PageResult<TimeSheetResult> getByContract(
            @PathVariable Long contractId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return timeSheetFacade.getByContract(contractId, PageRequest.of(page, size));
    }

    @GetMapping("/by-employee/{employeeId}")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.view')")
    public PageResult<TimeSheetResult> getByEmployee(
            @PathVariable Long employeeId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return timeSheetFacade.getByEmployee(employeeId, PageRequest.of(page, size));
    }

    @GetMapping("/by-period")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.view')")
    public PageResult<TimeSheetResult> getByPeriod(
            @RequestParam LocalDate start,
            @RequestParam LocalDate end,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return timeSheetFacade.getByPeriod(start, end, PageRequest.of(page, size));
    }

    @GetMapping("/hours-summaries")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.view')")
    public List<TimeSheetSummaryResult> getSummaries(
            @RequestParam LocalDate start,
            @RequestParam LocalDate end
    ) {
        return timeSheetFacade.findHoursSummaries(start, end);
    }

    @PostMapping("/{id}/approve")
    @PreAuthorize("hasAuthority('timesheet.approve')")
    public ResponseEntity<TimeSheetResult> approve(@PathVariable Long id, Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof CurrentUser user)) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        return ResponseEntity.ok(timeSheetFacade.approve(id, user.userId()));
    }

    @PostMapping("/{id}/reject")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.approve')")
    public TimeSheetResult reject(@PathVariable Long id) {
        return timeSheetFacade.reject(id);
    }

    @PostMapping("/{id}/submit")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.edit')")
    public TimeSheetResult submit(@PathVariable Long id) {
        return timeSheetFacade.submit(id);
    }

    @PostMapping("/{id}/reopen")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.edit')")
    public TimeSheetResult reopen(@PathVariable Long id) {
        return timeSheetFacade.reopen(id);
    }

    @PostMapping("/{id}/entries")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.edit')")
    public TimeSheetResult addEntry(@PathVariable Long id, @RequestBody TimeSheetEntryCommand command) {
        return timeSheetFacade.addEntry(id, command);
    }

    @PatchMapping("/{id}/entries/{entryId}")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.edit')")
    public TimeSheetResult updateEntry(
            @PathVariable Long id,
            @PathVariable Long entryId,
            @RequestBody TimeSheetEntryCommand command
    ) {
        return timeSheetFacade.updateEntry(id, entryId, command);
    }

    @DeleteMapping("/{id}/entries/{entryId}")
    @ResponseStatus(HttpStatus.OK)
    @PreAuthorize("hasAuthority('timesheet.edit')")
    public TimeSheetResult removeEntry(@PathVariable Long id, @PathVariable Long entryId) {
        return timeSheetFacade.removeEntry(id, entryId);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAuthority('timesheet.edit')")
    public void delete(@PathVariable Long id) {
        timeSheetFacade.delete(id);
    }
}
