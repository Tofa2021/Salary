package com.example.backend.employee.domain.model;

import com.example.backend.employee.domain.exception.employee.DismissalDateBeforeHireDateException;
import com.example.backend.employee.domain.exception.employee.EmployeeDismissedException;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Getter
@NoArgsConstructor
public class Employee {
    private Long id;

    private String personnelNumber;
    private String surname;
    private String name;
    private String middleName;

    private String passportSeries;
    private String passportNumber;
    private String identificationNumber;

    private LocalDate birthDate;
    private LocalDate hireDate;
    private LocalDate dismissalDate;

    private String email;
    private String phone;

    private Gender gender;

    private int dependentChildrenCount;
    private boolean disabled;

    public static Employee hire(
            String personnelNumber,
            String surname,
            String name,
            String middleName,
            String passportSeries,
            String passportNumber,
            String identificationNumber,
            String email,
            String phone,
            Gender gender,
            LocalDate birthDate,
            LocalDate hireDate,
            int dependentChildrenCount,
            boolean disabled
    ) {
        if (personnelNumber == null || personnelNumber.isBlank()) {
            throw new IllegalArgumentException("personnelNumber is required");
        }
        if (surname == null || surname.isBlank()) {
            throw new IllegalArgumentException("surname is required");
        }
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("name is required");
        }
        if (hireDate == null) {
            throw new IllegalArgumentException("hireDate is required");
        }
        if (dependentChildrenCount < 0) {
            throw new IllegalArgumentException("childrenCount >= 0");
        }

        Employee employee = new Employee();
        employee.personnelNumber = personnelNumber;
        employee.surname = surname;
        employee.name = name;
        employee.middleName = middleName;
        employee.passportSeries = passportSeries;
        employee.passportNumber = passportNumber;
        employee.identificationNumber = identificationNumber;
        employee.email = email;
        employee.phone = phone;
        employee.birthDate = birthDate;
        employee.gender = gender;
        employee.hireDate = hireDate;
        employee.disabled = disabled;
        employee.dependentChildrenCount = dependentChildrenCount;
        return employee;
    }

    public static Employee rehydrate(
            Long id,
            String personnelNumber,
            String surname,
            String name,
            String middleName,
            String passportSeries,
            String passportNumber,
            String identificationNumber,
            LocalDate birthDate,
            LocalDate hireDate,
            LocalDate dismissalDate,
            String email,
            String phone,
            Gender gender,
            int dependentChildrenCount,
            boolean disabled
    ) {
        Employee employee = new Employee();
        employee.id = id;
        employee.personnelNumber = personnelNumber;
        employee.surname = surname;
        employee.name = name;
        employee.middleName = middleName;
        employee.passportSeries = passportSeries;
        employee.passportNumber = passportNumber;
        employee.identificationNumber = identificationNumber;
        employee.birthDate = birthDate;
        employee.hireDate = hireDate;
        employee.dismissalDate = dismissalDate;
        employee.email = email;
        employee.phone = phone;
        employee.gender = gender;
        employee.dependentChildrenCount = dependentChildrenCount;
        employee.disabled = disabled;
        return employee;
    }

    public void dismiss(LocalDate date) {
        if (date == null) {
            throw new IllegalArgumentException("dismissalDate is required");
        }
        ensureNotDismissed();
        if (date.isBefore(hireDate)) {
            throw new DismissalDateBeforeHireDateException(hireDate, date);
        }
        this.dismissalDate = date;
    }

    public void rehire(LocalDate newHireDate, LocalDate latestContractEndDate) {
        if (newHireDate == null) {
            throw new IllegalArgumentException("newHireDate is required");
        }
        if (this.dismissalDate == null) {
            throw new IllegalStateException("Employee is already active");
        }
        if (newHireDate.isBefore(this.dismissalDate)) {
            throw new DismissalDateBeforeHireDateException(newHireDate, this.dismissalDate);
        }
        if (latestContractEndDate != null && newHireDate.isBefore(latestContractEndDate)) {
            throw new DismissalDateBeforeHireDateException(newHireDate, latestContractEndDate);
        }
        this.hireDate = newHireDate;
        this.dismissalDate = null;
    }

    public boolean isDismissed() {
        return dismissalDate != null;
    }

    public void ensureNotDismissed() {
        if (isDismissed()) {
            throw new EmployeeDismissedException(id);
        }
    }

    public void updatePersonalData(String surname, String name, String middleName) {
        ensureNotDismissed();
        if (surname != null) {
            if (surname.isBlank()) {
                throw new IllegalArgumentException("surname cannot be empty");
            }
            this.surname = surname;
        }
        if (name != null) {
            if (name.isBlank()) {
                throw new IllegalArgumentException("name cannot be empty");
            }
            this.name = name;
        }
        if (middleName != null) {
            this.middleName = middleName;
        }
    }

    public void updateContacts(String email, String phone) {
        ensureNotDismissed();
        if (email != null) {
            this.email = email;
        }
        if (phone != null) {
            this.phone = phone;
        }
    }

    public void updateDocuments(
            String passportSeries,
            String passportNumber,
            String identificationNumber,
            LocalDate birthDate,
            Gender gender
    ) {
        ensureNotDismissed();
        if (passportSeries != null) {
            this.passportSeries = passportSeries;
        }
        if (passportNumber != null) {
            this.passportNumber = passportNumber;
        }
        if (identificationNumber != null) {
            this.identificationNumber = identificationNumber;
        }
        if (birthDate != null) {
            this.birthDate = birthDate;
        }
        if (gender != null) {
            this.gender = gender;
        }
    }

    public void updateBenefits(Boolean disabled, Integer dependentChildrenCount) {
        ensureNotDismissed();
        if (disabled != null) {
            this.disabled = disabled;
        }
        if (dependentChildrenCount != null) {
            if (dependentChildrenCount < 0) {
                throw new IllegalArgumentException("childrenCount >= 0");
            }
            this.dependentChildrenCount = dependentChildrenCount;
        }
    }
}
