package com.calibo.attendance_system.config;

import com.calibo.attendance_system.entity.*;
import com.calibo.attendance_system.enums.*;
import com.calibo.attendance_system.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
public class DataSeeder implements CommandLineRunner {
    private final UserRepository userRepo;
    private final BatchRepository batchRepo;
    private final LearnerBatchRepository lbRepo;
    private final AttendanceRepository attRepo;
    private final PasswordEncoder encoder;

    public DataSeeder(UserRepository userRepo, BatchRepository batchRepo, LearnerBatchRepository lbRepo, AttendanceRepository attRepo, PasswordEncoder encoder) {
        this.userRepo = userRepo;
        this.batchRepo = batchRepo;
        this.lbRepo = lbRepo;
        this.attRepo = attRepo;
        this.encoder = encoder;
    }

    @Override
    public void run(String... args) {
        if (userRepo.findByEmail("admin@calibo.com").isPresent()) return;

        userRepo.save(User.builder().name("Gudavalii Achyuth").email("admin@calibo.com")
                .password(encoder.encode("admin123")).role(Role.ADMIN).studentOrEmpId("EMP001").build());

        User trainer = userRepo.save(User.builder().name("Dokku Naga Suneetha").email("trainer@calibo.com")
                .password(encoder.encode("trainer123")).role(Role.TRAINER).studentOrEmpId("TRN001").build());

        User learner1 = userRepo.save(User.builder().name("Donthineni Bharath Sai").email("learner@calibo.com")
                .password(encoder.encode("learner123")).role(Role.LEARNER).studentOrEmpId("238T1A0535").build());

        User learner2 = userRepo.save(User.builder().name("Dutta Kavya").email("kavya@calibo.com")
                .password(encoder.encode("learner123")).role(Role.LEARNER).studentOrEmpId("238T1A0536").build());

        Batch batch = batchRepo.save(Batch.builder().batchCode("CALIBO-FS-01").batchName("Full Stack Java & React")
                .startDate(LocalDate.now().minusDays(30)).endDate(LocalDate.now().plusDays(60)).trainer(trainer).build());

        lbRepo.save(LearnerBatch.builder().learner(learner1).batch(batch).build());
        lbRepo.save(LearnerBatch.builder().learner(learner2).batch(batch).build());

        attRepo.save(Attendance.builder().learner(learner1).batch(batch).attendanceDate(LocalDate.now().minusDays(2))
                .status(AttendanceStatus.PRESENT).markedBy(trainer.getEmail()).updatedAt(LocalDateTime.now()).build());
        attRepo.save(Attendance.builder().learner(learner1).batch(batch).attendanceDate(LocalDate.now().minusDays(1))
                .status(AttendanceStatus.LATE).markedBy(trainer.getEmail()).updatedAt(LocalDateTime.now()).build());
        attRepo.save(Attendance.builder().learner(learner2).batch(batch).attendanceDate(LocalDate.now().minusDays(1))
                .status(AttendanceStatus.PRESENT).markedBy(trainer.getEmail()).updatedAt(LocalDateTime.now()).build());
    }
}