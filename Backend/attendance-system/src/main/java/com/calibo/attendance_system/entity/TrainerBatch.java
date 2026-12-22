package com.calibo.attendance_system.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "trainer_batches", uniqueConstraints = @UniqueConstraint(columnNames = {"trainer_id", "batch_id"}))
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrainerBatch {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "trainer_id", nullable = false)
    private User trainer;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "batch_id", nullable = false)
    private Batch batch;

    @Builder.Default
    private LocalDateTime assignedAt = LocalDateTime.now();
}