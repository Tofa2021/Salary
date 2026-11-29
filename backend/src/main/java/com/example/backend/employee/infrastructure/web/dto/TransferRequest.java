package com.example.backend.employee.infrastructure.web.dto;

public record TransferRequest(Long newDepartmentId, Long newPositionId) {
}
