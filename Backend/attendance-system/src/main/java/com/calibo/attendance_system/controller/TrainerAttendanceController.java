package com.calibo.attendance_system.controller;

import com.calibo.attendance_system.dto.BulkAttendanceRequest;
import com.calibo.attendance_system.entity.*;
import com.calibo.attendance_system.enums.*;
import com.calibo.attendance_system.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class TrainerAttendanceController {
    private final UserRepository userRepo;
    private final BatchRepository batchRepo;
    private final LearnerBatchRepository lbRepo;
    private final AttendanceRepository attRepo;

    public TrainerAttendanceController(UserRepository userRepo, BatchRepository batchRepo, LearnerBatchRepository lbRepo, AttendanceRepository attRepo) {
        this.userRepo = userRepo;
        this.batchRepo = batchRepo;
        this.lbRepo = lbRepo;
        this.attRepo = attRepo;
    }

    @GetMapping("/trainer/batches")
    public List<Batch> trainerBatches(Authentication auth) {
        User user = userRepo.findByEmail(auth.getName()).orElseThrow();
        if (user.getRole() == Role.ADMIN) return batchRepo.findAll();
        return batchRepo.findByTrainerId(user.getId());
    }

    @GetMapping("/trainer/batches/{batchId}/learners")
    public List<User> batchLearners(@PathVariable Long batchId) {
        return lbRepo.findByBatchId(batchId).stream().map(lb -> lb.getLearner()).toList();
    }

    @GetMapping("/attendance")
    public List<Attendance> getAttendance(@RequestParam Long batchId, @RequestParam String date) {
        return attRepo.findByBatchIdAndAttendanceDate(batchId, LocalDate.parse(date));
    }

    @GetMapping("/attendance/history")
    public List<Attendance> getHistory(@RequestParam Long batchId) {
        return attRepo.findByBatchIdOrderByAttendanceDateDesc(batchId);
    }

    @PostMapping("/attendance/bulk")
    public ResponseEntity<?> markBulk(@RequestBody BulkAttendanceRequest body, Authentication auth) {
        Long batchId = body.batchId();
        LocalDate date = LocalDate.parse(body.attendanceDate());
        Batch batch = batchRepo.findById(batchId).orElseThrow();

        for (BulkAttendanceRequest.AttendanceRow rec : body.records()) {
            Long learnerId = rec.learnerId();
            AttendanceStatus status = AttendanceStatus.valueOf(rec.status());
            User learner = userRepo.findById(learnerId).orElseThrow();

            Attendance att = attRepo.findByLearnerIdAndBatchIdAndAttendanceDate(learnerId, batchId, date)
                    .orElse(Attendance.builder().learner(learner).batch(batch).attendanceDate(date).build());
            att.setStatus(status);
            att.setMarkedBy(auth.getName());
            att.setUpdatedAt(LocalDateTime.now());
            attRepo.save(att);
        }
        return ResponseEntity.ok(Map.of("message", "Attendance saved"));
    }
}