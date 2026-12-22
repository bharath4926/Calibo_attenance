package com.calibo.attendance_system.dto;

public record BatchReportDTO(
        Long batchId,
        String batchCode,
        String batchName,
        String trainerName,
        int totalRecords,
        int attendancePercentage
) {}