package com.calibo.attendance_system.controller;

import com.calibo.attendance_system.entity.AttendanceAuditLog;
import com.calibo.attendance_system.entity.Holiday;
import com.calibo.attendance_system.entity.Notification;
import com.calibo.attendance_system.entity.User;
import com.calibo.attendance_system.repository.AttendanceAuditLogRepository;
import com.calibo.attendance_system.repository.HolidayRepository;
import com.calibo.attendance_system.repository.NotificationRepository;
import com.calibo.attendance_system.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class FeatureController {

    private final HolidayRepository holidayRepository;
    private final NotificationRepository notificationRepository;
    private final AttendanceAuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    // ==================== HOLIDAYS ====================

    @GetMapping("/holidays")
    public List<Holiday> getHolidays() {
        return holidayRepository.findAll();
    }

    @PostMapping("/holidays")
    public Holiday addHoliday(@RequestBody Holiday holiday) {
        return holidayRepository.save(holiday);
    }

    @DeleteMapping("/holidays/{id}")
    public ResponseEntity<?> deleteHoliday(@PathVariable Long id) {
        holidayRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Holiday deleted"));
    }

    // ==================== NOTIFICATIONS ====================

    @GetMapping("/notifications/my")
    public List<Notification> getMyNotifications(Authentication auth) {
        User user = userRepository.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(user.getId());
    }

    @PatchMapping("/notifications/{id}/read")
    public ResponseEntity<?> markNotificationRead(@PathVariable Long id) {
        Notification notification = notificationRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Notification not found"));
        notification.setRead(true);
        notificationRepository.save(notification);
        return ResponseEntity.ok(Map.of("message", "Marked as read"));
    }

    // ==================== AUDIT LOGS ====================

    @GetMapping("/audit-logs")
    public List<AttendanceAuditLog> getAuditLogs() {
        return auditLogRepository.findAll();
    }
}