package com.calibo.attendance_system.dto;

import java.time.LocalDate;

public record LeaveResponseDTO(
        Long id,
        String learnerName,
        String studentId,
        String batchName,
        LocalDate fromDate,
        LocalDate toDate,
        String leaveType,
        String remarks,
        String reviewerRemarks,
        String status
) {}