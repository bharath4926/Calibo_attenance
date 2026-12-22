package com.calibo.attendance_system.repository;

import com.calibo.attendance_system.entity.Attendance;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface AttendanceRepository extends JpaRepository<Attendance, Long> {
    List<Attendance> findByBatchIdAndAttendanceDate(Long batchId, LocalDate date);
    List<Attendance> findByBatchIdOrderByAttendanceDateDesc(Long batchId);
    List<Attendance> findByLearnerIdOrderByAttendanceDateDesc(Long learnerId);
    Optional<Attendance> findByLearnerIdAndBatchIdAndAttendanceDate(Long learnerId, Long batchId, LocalDate date);
    List<Attendance> findByAttendanceDate(LocalDate date);
}