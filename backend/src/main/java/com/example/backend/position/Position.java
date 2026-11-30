package com.example.backend.position;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
@Table(name = "positions")
public class Position {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, unique = true)
    private String name;

    @Column(name = "tariff_category", nullable = false)
    private int tariffCategory;

    @Column(name = "tariff_coefficient", nullable = false, precision = 10, scale = 4)
    private BigDecimal tariffCoefficient;

    @Column(name = "qualification_requirements")
    private String qualificationRequirements;

    public Position(String name, int tariffCategory, BigDecimal tariffCoefficient, String qualificationRequirements) {
        this.name = name;
        this.tariffCategory = tariffCategory;
        this.tariffCoefficient = tariffCoefficient;
        this.qualificationRequirements = qualificationRequirements;
    }
}
