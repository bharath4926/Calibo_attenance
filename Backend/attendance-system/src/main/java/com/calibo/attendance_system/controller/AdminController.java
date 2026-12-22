package com.calibo.attendance_system.controller;

import com.calibo.attendance_system.entity.*;
import com.calibo.attendance_system.enums.*;
import com.calibo.attendance_system.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class AdminController {
    private final UserRepository userRepo;
    private final BatchRepository batchRepo;
    private final LearnerBatchRepository lbRepo;
    private final AttendanceRepository attRepo;
    private final PasswordEncoder encoder;

    @GetMapping("/summary")
    public Map<String, Object> summary() {
        long learners = userRepo.countByRole(Role.LEARNER);
        long trainers = userRepo.countByRole(Role.TRAINER);
        long batches = batchRepo.count();
        List<Attendance> today = attRepo.findByAttendanceDate(LocalDate.now());
        long present = today.stream()
                .filter(a -> a.getStatus() == AttendanceStatus.PRESENT || a.getStatus() == AttendanceStatus.LATE)
                .count();
        int pct = today.isEmpty() ? 100 : (int) Math.round((present * 100.0) / today.size());
        return Map.of("learners", learners, "trainers", trainers, "batches", batches, "attendanceToday", pct);
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() {
        long learners = userRepo.countByRole(Role.LEARNER);
        long trainers = userRepo.countByRole(Role.TRAINER);
        long batches = batchRepo.count();
        List<Attendance> today = attRepo.findByAttendanceDate(LocalDate.now());
        long present = today.stream()
                .filter(a -> a.getStatus() == AttendanceStatus.PRESENT || a.getStatus() == AttendanceStatus.LATE)
                .count();
        int pct = today.isEmpty() ? 100 : (int) Math.round((present * 100.0) / today.size());
        return Map.of(
                "totalLearners", learners,
                "totalTrainers", trainers,
                "totalBatches", batches,
                "todayAttendancePercentage", pct
        );
    }

    @GetMapping("/users")
    public List<User> getAllUsers() {
        return userRepo.findAll();
    }

    @PostMapping("/users")
    public User createUser(@RequestBody Map<String, String> body) {
        Role role = Role.valueOf(body.getOrDefault("role", "LEARNER").toUpperCase());
        return userRepo.save(User.builder()
                .name(body.get("name"))
                .email(body.get("email"))
                .password(encoder.encode(body.getOrDefault("password", "calibo123")))
                .studentOrEmpId(body.get("studentOrEmpId"))
                .role(role)
                .build());
    }

    @PutMapping("/users/{id}")
    public User updateUser(@PathVariable Long id, @RequestBody Map<String, String> body) {
        User u = userRepo.findById(id).orElseThrow();
        if (body.get("name") != null && !body.get("name").isBlank()) {
            u.setName(body.get("name"));
        }
        if (body.get("email") != null && !body.get("email").isBlank()) {
            u.setEmail(body.get("email"));
        }
        if (body.get("studentOrEmpId") != null) {
            u.setStudentOrEmpId(body.get("studentOrEmpId"));
        }
        if (body.get("role") != null && !body.get("role").isBlank()) {
            u.setRole(Role.valueOf(body.get("role").toUpperCase()));
        }
        if (body.get("password") != null && !body.get("password").isBlank()) {
            u.setPassword(encoder.encode(body.get("password")));
        }
        return userRepo.save(u);
    }

    @DeleteMapping("/users/{id}")
    public ResponseEntity<?> deleteUser(@PathVariable Long id) {
        userRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "User removed"));
    }

    @GetMapping("/batches")
    public List<Batch> getBatches() {
        return batchRepo.findAll();
    }

    @PostMapping("/batches")
    public Batch createBatch(@RequestBody Map<String, String> body) {
        User trainer = body.get("trainerId") != null && !body.get("trainerId").isEmpty()
                ? userRepo.findById(Long.parseLong(body.get("trainerId"))).orElse(null)
                : null;
        return batchRepo.save(Batch.builder()
                .batchCode(body.get("batchCode"))
                .batchName(body.get("batchName"))
                .startDate(LocalDate.parse(body.getOrDefault("startDate", LocalDate.now().toString())))
                .endDate(LocalDate.parse(body.getOrDefault("endDate", LocalDate.now().plusMonths(3).toString())))
                .trainer(trainer)
                .build());
    }

    @PutMapping("/batches/{id}")
    public Batch updateBatch(@PathVariable Long id, @RequestBody Map<String, String> body) {
        Batch b = batchRepo.findById(id).orElseThrow();
        if (body.get("batchCode") != null && !body.get("batchCode").isBlank()) {
            b.setBatchCode(body.get("batchCode"));
        }
        if (body.get("batchName") != null && !body.get("batchName").isBlank()) {
            b.setBatchName(body.get("batchName"));
        }
        if (body.get("startDate") != null && !body.get("startDate").isBlank()) {
            b.setStartDate(LocalDate.parse(body.get("startDate")));
        }
        if (body.get("endDate") != null && !body.get("endDate").isBlank()) {
            b.setEndDate(LocalDate.parse(body.get("endDate")));
        }
        if (body.containsKey("trainerId")) {
            String tid = body.get("trainerId");
            b.setTrainer(tid != null && !tid.isBlank()
                    ? userRepo.findById(Long.parseLong(tid)).orElse(null)
                    : null);
        }
        return batchRepo.save(b);
    }

    @DeleteMapping("/batches/{id}")
    public ResponseEntity<?> deleteBatch(@PathVariable Long id) {
        batchRepo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Batch removed"));
    }

    @PostMapping("/batches/{batchId}/learners")
    public ResponseEntity<?> assignLearnerToBatch(@PathVariable Long batchId, @RequestBody Map<String, Long> body) {
        Long learnerId = body.get("learnerId");
        Batch batch = batchRepo.findById(batchId).orElseThrow();
        if (learnerId != null && !lbRepo.existsByLearnerIdAndBatchId(learnerId, batch.getId())) {
            lbRepo.save(LearnerBatch.builder()
                    .learner(userRepo.findById(learnerId).orElseThrow())
                    .batch(batch)
                    .build());
        }
        return ResponseEntity.ok(Map.of("message", "Assigned successfully"));
    }

    @GetMapping("/learners")
    public List<User> getLearners() {
        return userRepo.findByRole(Role.LEARNER);
    }

    @PostMapping("/learners")
    public User createLearner(@RequestBody Map<String, String> body) {
        return userRepo.save(User.builder()
                .name(body.get("name"))
                .email(body.get("email"))
                .password(encoder.encode(body.getOrDefault("password", "learner123")))
                .studentOrEmpId(body.get("studentOrEmpId"))
                .role(Role.LEARNER)
                .build());
    }

    @GetMapping("/trainers")
    public List<User> getTrainers() {
        return userRepo.findByRole(Role.TRAINER);
    }

    @PostMapping("/trainers")
    public User createTrainer(@RequestBody Map<String, String> body) {
        return userRepo.save(User.builder()
                .name(body.get("name"))
                .email(body.get("email"))
                .password(encoder.encode(body.getOrDefault("password", "trainer123")))
                .studentOrEmpId(body.get("studentOrEmpId"))
                .role(Role.TRAINER)
                .build());
    }

    @PostMapping("/assignments")
    public ResponseEntity<?> assign(@RequestBody Map<String, Long> body) {
        Batch batch = batchRepo.findById(body.get("batchId")).orElseThrow();
        if (body.get("trainerId") != null) {
            batch.setTrainer(userRepo.findById(body.get("trainerId")).orElseThrow());
            batchRepo.save(batch);
        }
        if (body.get("learnerId") != null && !lbRepo.existsByLearnerIdAndBatchId(body.get("learnerId"), batch.getId())) {
            lbRepo.save(LearnerBatch.builder()
                    .learner(userRepo.findById(body.get("learnerId")).orElseThrow())
                    .batch(batch)
                    .build());
        }
        return ResponseEntity.ok(Map.of("message", "Assigned successfully"));
    }
}