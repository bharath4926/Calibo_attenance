package com.calibo.attendance_system.controller;

import com.calibo.attendance_system.dto.BatchReportDTO;
import com.calibo.attendance_system.dto.LeaveResponseDTO;
import com.calibo.attendance_system.entity.Attendance;
import com.calibo.attendance_system.entity.Batch;
import com.calibo.attendance_system.entity.LeaveApplication;
import com.calibo.attendance_system.entity.User;
import com.calibo.attendance_system.enums.AttendanceStatus;
import com.calibo.attendance_system.enums.LeaveStatus;
import com.calibo.attendance_system.repository.AttendanceRepository;
import com.calibo.attendance_system.repository.BatchRepository;
import com.calibo.attendance_system.repository.LeaveApplicationRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class LeaveReportController {
    private final LeaveApplicationRepository leaveRepo;
    private final AttendanceRepository attRepo;
    private final BatchRepository batchRepo;

    public LeaveReportController(
            LeaveApplicationRepository leaveRepo,
            AttendanceRepository attRepo,
            BatchRepository batchRepo
    ) {
        this.leaveRepo = leaveRepo;
        this.attRepo = attRepo;
        this.batchRepo = batchRepo;
    }

    @GetMapping("/leave/pending")
    public List<LeaveResponseDTO> pendingLeaves() {
        return leaveRepo.findByStatusOrderByAppliedAtAsc(LeaveStatus.PENDING).stream()
                .map(l -> new LeaveResponseDTO(
                        l.getId(),
                        l.getLearner() != null ? l.getLearner().getName() : "Unknown",
                        l.getLearner() != null ? l.getLearner().getStudentOrEmpId() : "",
                        l.getBatch() != null ? l.getBatch().getBatchName() : "Unassigned",
                        l.getFromDate(),
                        l.getToDate(),
                        l.getLeaveType(),
                        l.getRemarks(),
                        l.getReviewerRemarks(),
                        l.getStatus().name()
                ))
                .toList();
    }

    @PatchMapping("/leave/{id}/decision")
    public ResponseEntity<?> decideLeave(
            @PathVariable Long id,
            @RequestBody Map<String, String> body,
            Authentication auth
    ) {
        LeaveApplication leave = leaveRepo.findById(id).orElseThrow();
        LeaveStatus decision = LeaveStatus.valueOf(body.get("status"));
        leave.setStatus(decision);
        leave.setReviewerRemarks(body.getOrDefault("reviewerRemarks", ""));
        leaveRepo.save(leave);

        if (decision == LeaveStatus.APPROVED) {
            for (LocalDate d = leave.getFromDate(); !d.isAfter(leave.getToDate()); d = d.plusDays(1)) {
                Attendance att = attRepo.findByLearnerIdAndBatchIdAndAttendanceDate(
                                leave.getLearner().getId(),
                                leave.getBatch().getId(),
                                d
                        )
                        .orElse(Attendance.builder()
                                .learner(leave.getLearner())
                                .batch(leave.getBatch())
                                .attendanceDate(d)
                                .build());
                att.setStatus(AttendanceStatus.ON_LEAVE);
                att.setMarkedBy("LEAVE_APPROVED:" + auth.getName());
                att.setUpdatedAt(LocalDateTime.now());
                attRepo.save(att);
            }
        }
        return ResponseEntity.ok(Map.of("message", "Leave updated to " + decision.name()));
    }

    @GetMapping("/reports/batch")
    public List<BatchReportDTO> batchReport() {
        List<BatchReportDTO> out = new ArrayList<>();
        for (Batch b : batchRepo.findAll()) {
            List<Attendance> recs = attRepo.findByBatchIdOrderByAttendanceDateDesc(b.getId());
            long attended = recs.stream()
                    .filter(a -> a.getStatus() == AttendanceStatus.PRESENT || a.getStatus() == AttendanceStatus.LATE)
                    .count();
            long countable = recs.stream()
                    .filter(a -> a.getStatus() != AttendanceStatus.ON_LEAVE)
                    .count();
            int pct = countable == 0 ? 100 : (int) Math.round((attended * 100.0) / countable);
            out.add(new BatchReportDTO(
                    b.getId(),
                    b.getBatchCode(),
                    b.getBatchName(),
                    b.getTrainer() != null ? b.getTrainer().getName() : "Unassigned",
                    recs.size(),
                    pct
            ));
        }
        return out;
    }

    @GetMapping("/reports/daily")
    public Map<String, Object> dailyReport(
            @RequestParam Long batchId,
            @RequestParam String date
    ) {
        LocalDate target = LocalDate.parse(date);
        List<Attendance> recs = attRepo.findByBatchIdOrderByAttendanceDateDesc(batchId).stream()
                .filter(a -> target.equals(a.getAttendanceDate()))
                .toList();

        long present = recs.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long absent = recs.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        long late = recs.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        long onLeave = recs.stream().filter(a -> a.getStatus() == AttendanceStatus.ON_LEAVE).count();

        ArrayList<Object> learners = new ArrayList<>();
        for (Attendance a : recs) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("learnerId", a.getLearner() != null ? a.getLearner().getId() : null);
            row.put("studentOrEmpId", a.getLearner() != null ? a.getLearner().getStudentOrEmpId() : "");
            row.put("name", a.getLearner() != null ? a.getLearner().getName() : "Unknown");
            row.put("status", a.getStatus().name());
            row.put("markedBy", a.getMarkedBy() != null ? a.getMarkedBy() : "");
            learners.add(row);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("batchId", batchId);
        result.put("date", target.toString());
        result.put("present", present);
        result.put("absent", absent);
        result.put("late", late);
        result.put("onLeave", onLeave);
        result.put("records", learners);
        return result;
    }

    @GetMapping("/reports/monthly")
    public Map<String, Object> monthlyReport(
            @RequestParam Long batchId,
            @RequestParam int year,
            @RequestParam int month
    ) {
        YearMonth ym = YearMonth.of(year, month);
        List<Attendance> recs = attRepo.findByBatchIdOrderByAttendanceDateDesc(batchId).stream()
                .filter(a -> a.getAttendanceDate() != null
                        && a.getAttendanceDate().getYear() == ym.getYear()
                        && a.getAttendanceDate().getMonthValue() == ym.getMonthValue())
                .toList();

        Map<Long, List<Attendance>> byLearner = new LinkedHashMap<>();
        for (Attendance a : recs) {
            if (a.getLearner() == null) continue;
            byLearner.computeIfAbsent(a.getLearner().getId(), k -> new ArrayList<>()).add(a);
        }

        ArrayList<Object> summaries = new ArrayList<>();
        for (List<Attendance> lRecs : byLearner.values()) {
            User learner = lRecs.get(0).getLearner();
            long present = lRecs.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
            long late = lRecs.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
            long absent = lRecs.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
            long onLeave = lRecs.stream().filter(a -> a.getStatus() == AttendanceStatus.ON_LEAVE).count();
            long totalWorking = lRecs.size();
            long countable = totalWorking - onLeave;
            int pct = countable <= 0 ? 100 : (int) Math.round(((present + late) * 100.0) / countable);

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("learnerId", learner.getId());
            row.put("studentOrEmpId", learner.getStudentOrEmpId() != null ? learner.getStudentOrEmpId() : "");
            row.put("name", learner.getName());
            row.put("totalWorkingDays", totalWorking);
            row.put("presentDays", present);
            row.put("lateDays", late);
            row.put("absentDays", absent);
            row.put("approvedLeaveDays", onLeave);
            row.put("attendancePercentage", pct);
            summaries.add(row);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("batchId", batchId);
        result.put("year", year);
        result.put("month", month);
        result.put("summaries", summaries);
        return result;
    }

    @GetMapping("/reports/learner/{learnerId}")
    public Map<String, Object> learnerReport(@PathVariable Long learnerId) {
        List<Attendance> recs = attRepo.findByLearnerIdOrderByAttendanceDateDesc(learnerId);
        List<LeaveApplication> leaves = leaveRepo.findByLearnerIdOrderByAppliedAtDesc(learnerId);

        long present = recs.stream().filter(a -> a.getStatus() == AttendanceStatus.PRESENT).count();
        long late = recs.stream().filter(a -> a.getStatus() == AttendanceStatus.LATE).count();
        long absent = recs.stream().filter(a -> a.getStatus() == AttendanceStatus.ABSENT).count();
        long onLeave = recs.stream().filter(a -> a.getStatus() == AttendanceStatus.ON_LEAVE).count();
        long countable = recs.size() - onLeave;
        int pct = countable <= 0 ? 100 : (int) Math.round(((present + late) * 100.0) / countable);

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("learnerId", learnerId);
        result.put("totalRecords", recs.size());
        result.put("presentDays", present);
        result.put("lateDays", late);
        result.put("absentDays", absent);
        result.put("approvedLeaveDays", onLeave);
        result.put("attendancePercentage", pct);
        result.put("attendanceHistory", recs);
        result.put("leaveHistory", leaves);
        return result;
    }
}