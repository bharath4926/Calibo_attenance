package com.calibo.attendance_system.repository;

import com.calibo.attendance_system.entity.LearnerBatch;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface LearnerBatchRepository extends JpaRepository<LearnerBatch, Long> {
    List<LearnerBatch> findByBatchId(Long batchId);
    Optional<LearnerBatch> findFirstByLearnerId(Long learnerId);
    boolean existsByLearnerIdAndBatchId(Long learnerId, Long batchId);
}