package com.calibo.attendance_system.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "learner_batches", uniqueConstraints = @UniqueConstraint(columnNames = {"learner_id", "batch_id"}))
@Data @NoArgsConstructor @AllArgsConstructor @Builder
public class LearnerBatch {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    @JoinColumn(name = "learner_id")
    private User learner;

    @ManyToOne(optional = false)
    @JoinColumn(name = "batch_id")
    private Batch batch;
}