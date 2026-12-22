package com.calibo.attendance_system.dto;

import java.util.List;

public record BulkAttendanceRequest(
        Long batchId,
        String attendanceDate,
        List<AttendanceRow> records
) {
    public record AttendanceRow(Long learnerId, String status) {}
}