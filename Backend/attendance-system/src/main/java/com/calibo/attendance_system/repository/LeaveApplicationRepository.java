package com.calibo.attendance_system.repository;

import com.calibo.attendance_system.entity.LeaveApplication;
import com.calibo.attendance_system.enums.LeaveStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface LeaveApplicationRepository extends JpaRepository<LeaveApplication, Long> {
    List<LeaveApplication> findByLearnerIdOrderByAppliedAtDesc(Long learnerId);
    List<LeaveApplication> findByStatusOrderByAppliedAtAsc(LeaveStatus status);
    List<LeaveApplication> findByBatchIdAndStatusOrderByAppliedAtAsc(Long batchId, LeaveStatus status);
}   