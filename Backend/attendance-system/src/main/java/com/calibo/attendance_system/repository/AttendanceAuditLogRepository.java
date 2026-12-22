package com.calibo.attendance_system.repository;

import com.calibo.attendance_system.entity.AttendanceAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttendanceAuditLogRepository extends JpaRepository<AttendanceAuditLog, Long> {
}