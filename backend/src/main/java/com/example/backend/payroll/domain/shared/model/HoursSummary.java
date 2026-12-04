package com.example.backend.payroll.domain.shared.model;

import java.math.BigDecimal;
import java.util.EnumMap;
import java.util.Map;
import java.util.Objects;

public record HoursSummary(
        BigDecimal totalWorkedHours,
        Map<SurchargeHourType, BigDecimal> surchargeHours
) {
    public HoursSummary(
            BigDecimal totalWorkedHours,
            Map<SurchargeHourType, BigDecimal> surchargeHours
    ) {
        BigDecimal worked = Objects.requireNonNullElse(totalWorkedHours, BigDecimal.ZERO);
        if (worked.signum() < 0) {
            throw new IllegalArgumentException("totalWorkedHours must be >= 0");
        }

        EnumMap<SurchargeHourType, BigDecimal> normalized = new EnumMap<>(SurchargeHourType.class);
        if (surchargeHours != null) {
            for (Map.Entry<SurchargeHourType, BigDecimal> entry : surchargeHours.entrySet()) {
                SurchargeHourType type = Objects.requireNonNull(entry.getKey(), "hourType is required");
                BigDecimal value = Objects.requireNonNullElse(entry.getValue(), BigDecimal.ZERO);
                if (value.signum() < 0) {
                    throw new IllegalArgumentException(type + " hours must be >= 0");
                }
                if (value.compareTo(worked) > 0) {
                    throw new IllegalArgumentException(type + " hours cannot exceed totalWorkedHours");
                }
                if (value.signum() > 0) {
                    normalized.put(type, value);
                }
            }
        }

        this.totalWorkedHours = worked;
        this.surchargeHours = Map.copyOf(normalized);
    }

    public static HoursSummary empty() {
        return new HoursSummary(BigDecimal.ZERO, Map.of());
    }

    public BigDecimal surcharge(SurchargeHourType type) {
        Objects.requireNonNull(type, "type is required");
        return surchargeHours.getOrDefault(type, BigDecimal.ZERO);
    }
}
