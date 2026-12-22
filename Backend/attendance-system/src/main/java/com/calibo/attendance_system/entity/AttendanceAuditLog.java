package com.calibo.attendance_system.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "attendance_audit_log")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AttendanceAuditLog {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long attendanceId;
    private Long learnerId;
    private Long batchId;
    private LocalDate attendanceDate;
    private String oldStatus;
    private String newStatus;
    private String changedBy;
    private String reason;

    @Builder.Default
    private LocalDateTime changedAt = LocalDateTime.now();
}