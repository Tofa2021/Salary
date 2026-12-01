package com.example.backend.payroll.domain.shared.model;

import java.math.BigDecimal;
import java.util.EnumMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

public record HoursSummary(Map<HourType, BigDecimal> hoursByType) {
    public HoursSummary {
        Objects.requireNonNull(hoursByType, "hoursByType is required");
        EnumMap<HourType, BigDecimal> copy = new EnumMap<>(HourType.class);
        for (Map.Entry<HourType, BigDecimal> entry : hoursByType.entrySet()) {
            HourType type = Objects.requireNonNull(entry.getKey(), "hourType is required");
            BigDecimal value = Objects.requireNonNullElse(entry.getValue(), BigDecimal.ZERO);
            if (value.signum() < 0) {
                throw new IllegalArgumentException(type + " hours must be >= 0");
            }
            if (value.signum() > 0) {
                copy.put(type, value);
            }
        }
        hoursByType = Map.copyOf(copy);
    }

    public static HoursSummary empty() {
        return new HoursSummary(Map.of());
    }

    public static HoursSummary of(Map<HourType, BigDecimal> hoursByType) {
        return new HoursSummary(hoursByType);
    }

    public static HoursSummary of(HourType type, BigDecimal hours) {
        Objects.requireNonNull(type, "type is required");
        return new HoursSummary(Map.of(type, Objects.requireNonNullElse(hours, BigDecimal.ZERO)));
    }

    public BigDecimal get(HourType type) {
        Objects.requireNonNull(type, "type is required");
        return hoursByType.getOrDefault(type, BigDecimal.ZERO);
    }

    public BigDecimal total() {
        return hoursByType.values().stream()
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public BigDecimal totalFor(Set<HourType> types) {
        Objects.requireNonNull(types, "types is required");
        return types.stream()
                .map(this::get)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public HoursSummary with(HourType type, BigDecimal hours) {
        Objects.requireNonNull(type, "type is required");
        EnumMap<HourType, BigDecimal> copy = new EnumMap<>(HourType.class);
        copy.putAll(hoursByType);
        copy.put(type, Objects.requireNonNullElse(hours, BigDecimal.ZERO));
        return new HoursSummary(copy);
    }

    public boolean isEmpty() {
        return hoursByType.isEmpty();
    }
}
