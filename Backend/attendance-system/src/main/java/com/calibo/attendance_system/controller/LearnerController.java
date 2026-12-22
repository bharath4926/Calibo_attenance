package com.calibo.attendance_system.controller;

import com.calibo.attendance_system.entity.*;
import com.calibo.attendance_system.enums.*;
import com.calibo.attendance_system.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class LearnerController {
    private final UserRepository userRepo;
    private final LearnerBatchRepository lbRepo;
    private final AttendanceRepository attRepo;
    private final LeaveApplicationRepository leaveRepo;

    @GetMapping("/learner/me")
    public Map<String, Object> me(Authentication auth) {
        User learner = userRepo.findByEmail(auth.getName()).orElseThrow();
        LearnerBatch lb = lbRepo.findFirstByLearnerId(learner.getId()).orElse(null);
        List<Attendance> all = attRepo.findByLearnerIdOrderByAttendanceDateDesc(learner.getId());

        long attended = all.stream()
                .filter(a -> a.getStatus() == AttendanceStatus.PRESENT || a.getStatus() == AttendanceStatus.LATE)
                .count();
        long countable = all.stream()
                .filter(a -> a.getStatus() != AttendanceStatus.ON_LEAVE)
                .count();
        int pct = countable == 0 ? 100 : (int) Math.round((attended * 100.0) / countable);

        return Map.of(
                "name", learner.getName(),
                "email", learner.getEmail(),
                "studentId", learner.getStudentOrEmpId() != null ? learner.getStudentOrEmpId() : "",
                "batchName", lb != null ? lb.getBatch().getBatchName() : "Unassigned",
                "attendancePercentage", pct,
                "presentDays", attended,
                "totalCountableDays", countable
        );
    }

    @GetMapping("/learner/dashboard")
    public Map<String, Object> dashboard(Authentication auth) {
        User learner = userRepo.findByEmail(auth.getName()).orElseThrow();
        List<Attendance> all = attRepo.findByLearnerIdOrderByAttendanceDateDesc(learner.getId());

        long present = all.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long late = all.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        long absent = all.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        long countable = all.stream().filter(a -> a.getStatus() != AttendanceStatus.ON_LEAVE).count();
        int pct = countable == 0 ? 100 : (int) Math.round(((present + late) * 100.0) / countable);

        long pendingLeaves = leaveRepo.findByLearnerIdOrderByAppliedAtDesc(learner.getId()).stream()
                .filter(l -> l.getStatus() == LeaveStatus.PENDING)
                .count();

        return Map.of(
                "attendancePercentage", pct,
                "presentCount", present,
                "lateCount", late,
                "absentCount", absent,
                "pendingLeaves", pendingLeaves
        );
    }

    @GetMapping("/learner/batches")
    public List<Batch> myBatches(Authentication auth) {
        User learner = userRepo.findByEmail(auth.getName()).orElseThrow();
        LearnerBatch lb = lbRepo.findFirstByLearnerId(learner.getId()).orElse(null);
        return lb != null ? List.of(lb.getBatch()) : List.of();
    }

    @GetMapping("/learner/attendance")
    public List<Attendance> myAttendance(Authentication auth) {
        User learner = userRepo.findByEmail(auth.getName()).orElseThrow();
        return attRepo.findByLearnerIdOrderByAttendanceDateDesc(learner.getId());
    }

    @PostMapping({"/leave", "/learner/leaves"})
    public ResponseEntity<?> applyLeave(@RequestBody Map<String, String> body, Authentication auth) {
        User learner = userRepo.findByEmail(auth.getName()).orElseThrow();
        LearnerBatch lb = lbRepo.findFirstByLearnerId(learner.getId()).orElseThrow();
        LocalDate from = LocalDate.parse(body.get("fromDate"));
        LocalDate to = LocalDate.parse(body.get("toDate"));
        if (from.isAfter(to)) {
            return ResponseEntity.badRequest().body(Map.of("message", "From date cannot be after To date"));
        }

        LeaveApplication leave = leaveRepo.save(LeaveApplication.builder()
                .learner(learner)
                .batch(lb.getBatch())
                .fromDate(from)
                .toDate(to)
                .leaveType(body.getOrDefault("leaveType", "SICK"))
                .remarks(body.getOrDefault("remarks", ""))
                .status(LeaveStatus.PENDING)
                .appliedAt(LocalDateTime.now())
                .build());
        return ResponseEntity.status(201).body(leave);
    }

    @GetMapping({"/leave/my", "/learner/leaves"})
    public List<LeaveApplication> myLeaves(Authentication auth) {
        User learner = userRepo.findByEmail(auth.getName()).orElseThrow();
        return leaveRepo.findByLearnerIdOrderByAppliedAtDesc(learner.getId());
    }

    @DeleteMapping("/leave/{id}")
    public ResponseEntity<?> cancelLeave(@PathVariable Long id, Authentication auth) {
        User learner = userRepo.findByEmail(auth.getName()).orElseThrow();
        LeaveApplication leave = leaveRepo.findById(id).orElseThrow();
        if (!leave.getLearner().getId().equals(learner.getId())) {
            return ResponseEntity.status(403).build();
        }
        if (leave.getStatus() != LeaveStatus.PENDING) {
            return ResponseEntity.badRequest().body(Map.of("message", "Only pending leaves can be cancelled"));
        }
        leave.setStatus(LeaveStatus.CANCELLED);
        leaveRepo.save(leave);
        return ResponseEntity.ok(Map.of("message", "Leave cancelled"));
    }
}