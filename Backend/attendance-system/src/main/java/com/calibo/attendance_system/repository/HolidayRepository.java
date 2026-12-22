package com.calibo.attendance_system.repository;

import com.calibo.attendance_system.entity.Holiday;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HolidayRepository extends JpaRepository<Holiday, Long> {
}