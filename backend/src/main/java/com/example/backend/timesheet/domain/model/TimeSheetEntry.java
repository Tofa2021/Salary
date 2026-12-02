package com.example.backend.timesheet.domain.model;

import com.example.backend.payroll.domain.shared.model.HourType;
import lombok.Getter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

@Getter
public class TimeSheetEntry {
    private Long id;
    private LocalDate date;
    private TimeSheetEntryType type;
    private WorkHours totalWorkedHours;
    private Map<HourType, BigDecimal> surchargeHours;

    public static TimeSheetEntry create(
            LocalDate date,
            TimeSheetEntryType type,
            WorkHours totalWorkedHours,
            Map<HourType, BigDecimal> surchargeHours
    ) {
        if (date == null) {
            throw new IllegalArgumentException("date is required");
        }
        if (type == null) {
            throw new IllegalArgumentException("type is required");
        }

        validatePositiveHours(totalWorkedHours);
        validateHoursAndType(totalWorkedHours, type);
        Map<HourType, BigDecimal> normalizedSurcharge = normalizeSurchargeHours(type, totalWorkedHours, surchargeHours);

        TimeSheetEntry entry = new TimeSheetEntry();
        entry.date = date;
        entry.type = type;
        entry.totalWorkedHours = totalWorkedHours;
        entry.surchargeHours = normalizedSurcharge;
        return entry;
    }

    public static TimeSheetEntry rehydrate(
            Long id,
            LocalDate date,
            WorkHours totalWorkedHours,
            TimeSheetEntryType type,
            Map<HourType, BigDecimal> surchargeHours
    ) {
        TimeSheetEntry entry = new TimeSheetEntry();
        entry.id = id;
        entry.date = date;
        entry.totalWorkedHours = totalWorkedHours;
        entry.type = type;
        entry.surchargeHours = surchargeHours != null
                ? Collections.unmodifiableMap(new LinkedHashMap<>(surchargeHours))
                : Map.of();
        return entry;
    }

    private static void validatePositiveHours(WorkHours hours) {
        if (hours == null) {
            throw new IllegalArgumentException("hours is required");
        }
        if (hours.value().compareTo(BigDecimal.ZERO) < 0) {
            throw new IllegalArgumentException("hours must be >= 0");
        }
    }

    private static void validateHoursAndType(WorkHours hours, TimeSheetEntryType type) {
        if (type.isAbsence() && hours.value().compareTo(BigDecimal.ZERO) != 0) {
            throw new IllegalArgumentException("Hours must be 0 for absence type");
        }
        if (!type.isAbsence() && hours.value().compareTo(BigDecimal.ZERO) <= 0) {
            throw new IllegalArgumentException("Hours must be > 0 for working type");
        }
    }

    private static Map<HourType, BigDecimal> normalizeSurchargeHours(
            TimeSheetEntryType type,
            WorkHours totalWorkedHours,
            Map<HourType, BigDecimal> surchargeHours
    ) {
        if (type.isAbsence() || surchargeHours == null || surchargeHours.isEmpty()) {
            return Map.of();
        }

        Map<HourType, BigDecimal> normalized = new LinkedHashMap<>();
        for (Map.Entry<HourType, BigDecimal> item : surchargeHours.entrySet()) {
            HourType hourType = item.getKey();
            BigDecimal hours = item.getValue();

            if (hourType == null) {
                throw new IllegalArgumentException("surchargeHours key is required");
            }
            if (hours == null) {
                throw new IllegalArgumentException("surchargeHours value is required for " + hourType);
            }
            if (hours.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("surchargeHours must be >= 0 for " + hourType);
            }
            if (hours.compareTo(totalWorkedHours.value()) > 0) {
                throw new IllegalArgumentException("surchargeHours for " + hourType + " cannot exceed totalWorkedHours");
            }
            if (hours.compareTo(BigDecimal.ZERO) > 0) {
                normalized.put(hourType, hours);
            }
        }
        return Map.copyOf(normalized);
    }

    public void changeHours(WorkHours newTotalWorkedHours, Map<HourType, BigDecimal> newSurchargeHours) {
        validatePositiveHours(newTotalWorkedHours);
        validateHoursAndType(newTotalWorkedHours, this.type);
        Map<HourType, BigDecimal> normalizedSurcharge = normalizeSurchargeHours(this.type, newTotalWorkedHours, newSurchargeHours);

        this.totalWorkedHours = newTotalWorkedHours;
        this.surchargeHours = normalizedSurcharge;
    }

    public void changeType(TimeSheetEntryType newType) {
        if (newType == null) {
            throw new IllegalArgumentException("newType is required");
        }
        validateHoursAndType(totalWorkedHours, newType);
        Map<HourType, BigDecimal> normalizedSurcharge = normalizeSurchargeHours(newType, totalWorkedHours, this.surchargeHours);

        this.type = newType;
        this.surchargeHours = normalizedSurcharge;
    }

    public void changeTypeAndHours(
            TimeSheetEntryType newType,
            WorkHours newTotalWorkedHours,
            Map<HourType, BigDecimal> newSurchargeHours
    ) {
        if (newType == null) {
            throw new IllegalArgumentException("newType is required");
        }
        validatePositiveHours(newTotalWorkedHours);
        validateHoursAndType(newTotalWorkedHours, newType);
        Map<HourType, BigDecimal> normalizedSurcharge = normalizeSurchargeHours(newType, newTotalWorkedHours, newSurchargeHours);

        this.type = newType;
        this.totalWorkedHours = newTotalWorkedHours;
        this.surchargeHours = normalizedSurcharge;
    }
}
