# CALIBO AI Academy — Attendance & Leave Management System

A full-stack, role-based **Attendance and Leave Tracking System** built for **Calibo AI Academy** using **Spring Boot**, **PostgreSQL**, **React (Vite)**, and **JWT authentication**. It provides centralized attendance tracking, online leave workflows, monthly color-coded calendars, and downloadable reports across three roles: **Admin**, **Trainer**, and **Learner**.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React (Vite), Custom CSS (Obsidian & Electric Indigo Glassmorphic UI) |
| **Backend** | Java, Spring Boot, Spring Security, Spring Data JPA |
| **Database** | PostgreSQL |
| **Authentication** | HS256 JWT (Role-Based Access Control), BCrypt Password Hashing |
| **Build Tools** | Maven (`mvnw`), npm |

---

## Key Features

### Admin (`ADMIN`)
- **Command Center Dashboard:** Live metrics for total learners, active trainers, batches, and today's attendance percentage.
- **User & Batch Management:** Create, edit, and remove/deactivate users (Admins, Trainers, Learners) and training batches.
- **Assignments:** Assign trainers to batches and enroll learners into batches.
- **Leave Approvals:** Review pending leave requests with Approve/Reject actions and reviewer remarks.
- **Reports & Analytics:** Batch Summary, Daily Attendance Report, and Monthly Attendance Report with **CSV export**.

### Trainer (`TRAINER`)
- **Trainer Workspace:** View assigned batches and schedules.
- **Daily Attendance Marking:** Bulk mark attendance (`PRESENT`, `ABSENT`, `LATE`, `ON_LEAVE`) by batch and date.
- **Leave Approvals:** Review and approve/reject pending leave requests (approved leaves automatically update attendance records to `ON_LEAVE`).
- **Batch Reports:** Access daily, monthly, and batch-wise attendance reports with **CSV export**.

### Learner (`LEARNER`)
- **Personal Dashboard:** Automatic attendance percentage calculation (`PRESENT` + `LATE` divided by countable working days, excluding `ON_LEAVE`), counts, and pending leaves.
- **Monthly Attendance Calendar:** Interactive, color-coded monthly calendar (`Green` = Present, `Red` = Absent, `Yellow` = Late, `Blue` = On Leave, `Grey` = No Record / Holiday) plus session log and **CSV export**.
- **Leave Management:** Apply for leave (`SICK`, `CASUAL`, `EMERGENCY`), track approval status and reviewer remarks, and **cancel** pending leave requests.

---

## Project Structure

```text
attendance-leave-system/
├── Backend/
│   └── attendance-system/          # Spring Boot REST API (Port 8081)
│       ├── src/main/java/com/calibo/attendance_system/
│       │   ├── config/             # SecurityConfig, JwtUtil, DataSeeder
│       │   ├── controller/         # Auth, Admin, Trainer, Learner, LeaveReport
│       │   ├── dto/                # Data Transfer Objects
│       │   ├── entity/             # User, Batch, LearnerBatch, Attendance, LeaveApplication
│       │   ├── enums/              # Role, AttendanceStatus, LeaveStatus
│       │   └── repository/         # JPA Repositories
│       └── pom.xml
└── frontend/                       # React + Vite SPA (Port 5173)
    ├── src/
    │   ├── App.jsx
    │   └── index.css
    └── package.json
```

---

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@calibo.com` | `admin123` |
| **Trainer** | `trainer@calibo.com` | `trainer123` |
| **Learner** | `learner@calibo.com` | `learner123` |

---

## Local Setup Instructions

### 1. Prerequisites
- **Java 17+** (or JDK 21/25 as configured in `pom.xml`)
- **Node.js 18+** & **npm**
- **PostgreSQL** running locally

### 2. Database Setup
Create a PostgreSQL database named `attendance_system`:
```sql
CREATE DATABASE attendance_system;
```
Update your database credentials in `Backend/attendance-system/src/main/resources/application.properties` if needed.

### 3. Run the Backend (Spring Boot)
```powershell
cd Backend/attendance-system
.\mvnw.cmd spring-boot:run
```
The API will start on **`http://localhost:8081`**.

### 4. Run the Frontend (React + Vite)
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open **`http://localhost:5173`** in your browser.

---

## Core REST API Endpoints

| Category | Method | Endpoint | Description |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/login` | Authenticate user and receive JWT token |
| **Admin** | `GET` | `/api/admin/dashboard` | Admin dashboard metrics |
| **Admin** | `GET/POST/PUT/DELETE` | `/api/admin/users` | Manage users |
| **Admin** | `GET/POST/PUT/DELETE` | `/api/admin/batches` | Manage batches |
| **Admin** | `POST` | `/api/admin/batches/{batchId}/learners` | Assign learner to batch |
| **Trainer** | `GET` | `/api/trainer/batches` | List trainer's assigned batches |
| **Trainer** | `POST` | `/api/attendance/bulk` | Save bulk daily attendance |
| **Learner** | `GET` | `/api/learner/dashboard` | Learner attendance summary |
| **Learner** | `GET` | `/api/learner/attendance` | Learner attendance history |
| **Leave** | `POST/GET` | `/api/leave` / `/api/learner/leaves` | Apply for or view personal leaves |
| **Leave** | `DELETE` | `/api/leave/{id}` | Cancel a pending leave request |
| **Leave** | `GET` | `/api/leave/pending` | List pending leave requests |
| **Leave** | `PATCH` | `/api/leave/{id}/decision` | Approve or reject a leave request |
| **Reports** | `GET` | `/api/reports/batch` | Batch-wise attendance summary |
| **Reports** | `GET` | `/api/reports/daily` | Daily report (`?batchId=&date=`) |
| **Reports** | `GET` | `/api/reports/monthly` | Monthly report (`?batchId=&year=&month=`) |
| **Reports** | `GET` | `/api/reports/learner/{learnerId}` | Individual learner report |

---

## Entity Relationship Diagram (Mermaid)

```mermaid
erDiagram
    USERS ||--o{ BATCHES : "trains (trainer_id)"
    USERS ||--o{ LEARNER_BATCHES : "enrolled in"
    BATCHES ||--o{ LEARNER_BATCHES : "contains"
    USERS ||--o{ ATTENDANCE : "has record"
    BATCHES ||--o{ ATTENDANCE : "tracks"
    USERS ||--o{ LEAVE_APPLICATIONS : "submits"
    BATCHES ||--o{ LEAVE_APPLICATIONS : "for batch"

    USERS {
        bigint id PK
        string name
        string email
        string password
        string student_or_emp_id
        string role
    }
    BATCHES {
        bigint id PK
        string batch_code
        string batch_name
        date start_date
        date end_date
        bigint trainer_id FK
    }
    ATTENDANCE {
        bigint id PK
        bigint learner_id FK
        bigint batch_id FK
        date attendance_date
        string status
        string marked_by
    }
    LEAVE_APPLICATIONS {
        bigint id PK
        bigint learner_id FK
        bigint batch_id FK
        date from_date
        date to_date
        string leave_type
        string remarks
        string reviewer_remarks
        string status
    }
```

---

## Author
**Bharath** — [Calibo_attenance](https://github.com/bharath4926/Calibo_attenance)