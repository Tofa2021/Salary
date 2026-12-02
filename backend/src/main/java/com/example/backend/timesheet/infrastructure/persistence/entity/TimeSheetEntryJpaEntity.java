package com.example.backend.timesheet.infrastructure.persistence.entity;

import com.example.backend.payroll.domain.shared.model.SurchargeHourType;
import com.example.backend.timesheet.domain.model.TimeSheetEntryType;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

@Entity
@NoArgsConstructor
@Getter
@Setter
@Table(name = "time_sheet_entries")
public class TimeSheetEntryJpaEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne
    @JoinColumn(name = "timesheet_id", nullable = false)
    private TimeSheetJpaEntity timeSheet;

    @Column(nullable = false)
    private LocalDate date;

    @Column(name = "total_worked_hours", nullable = false, precision = 5, scale = 2)
    private BigDecimal totalWorkedHours;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TimeSheetEntryType type;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(
            name = "time_sheet_entry_surcharge_hours",
            joinColumns = @JoinColumn(name = "entry_id")
    )
    @MapKeyEnumerated(EnumType.STRING)
    @MapKeyColumn(name = "hour_type", nullable = false)
    @Column(name = "hours", nullable = false, precision = 5, scale = 2)
    private Map<SurchargeHourType, BigDecimal> surchargeHours = new LinkedHashMap<>();
}
