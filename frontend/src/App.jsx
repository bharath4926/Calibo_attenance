import { useState, useEffect } from "react";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8081";

const ROLE_COLORS = {
  ADMIN: { bg: "rgba(99, 102, 241, 0.18)", text: "#a5b4fc", border: "rgba(99, 102, 241, 0.4)" },
  TRAINER: { bg: "rgba(16, 185, 129, 0.18)", text: "#6ee7b7", border: "rgba(16, 185, 129, 0.4)" },
  LEARNER: { bg: "rgba(245, 158, 11, 0.18)", text: "#fcd34d", border: "rgba(245, 158, 11, 0.4)" },
};

const STATUS_STYLE = {
  PRESENT: { bg: "rgba(16, 185, 129, 0.22)", text: "#34d399", border: "rgba(16, 185, 129, 0.45)" },
  APPROVED: { bg: "rgba(16, 185, 129, 0.22)", text: "#34d399", border: "rgba(16, 185, 129, 0.45)" },
  ABSENT: { bg: "rgba(239, 68, 68, 0.22)", text: "#f87171", border: "rgba(239, 68, 68, 0.45)" },
  REJECTED: { bg: "rgba(239, 68, 68, 0.22)", text: "#f87171", border: "rgba(239, 68, 68, 0.45)" },
  CANCELLED: { bg: "rgba(148, 163, 184, 0.18)", text: "#94a3b8", border: "rgba(148, 163, 184, 0.35)" },
  LATE: { bg: "rgba(245, 158, 11, 0.22)", text: "#fbbf24", border: "rgba(245, 158, 11, 0.45)" },
  PENDING: { bg: "rgba(245, 158, 11, 0.22)", text: "#fbbf24", border: "rgba(245, 158, 11, 0.45)" },
  ON_LEAVE: { bg: "rgba(14, 165, 233, 0.22)", text: "#38bdf8", border: "rgba(14, 165, 233, 0.45)" },
};

function exportToCSV(filename, headers, rows) {
  const escape = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;
  const csv = [headers.map(escape).join(","), ...rows.map((r) => r.map(escape).join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function StatusBadge({ label }) {
  const st = STATUS_STYLE[label] || { bg: "rgba(148,163,184,0.16)", text: "#cbd5e1", border: "rgba(148,163,184,0.3)" };
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "4px 10px",
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: "0.04em",
        background: st.bg,
        color: st.text,
        border: `1px solid ${st.border}`,
      }}
    >
      {label}
    </span>
  );
}

export default function App() {
  const [auth, setAuth] = useState(() => {
    const saved = localStorage.getItem("calibo_auth");
    if (!saved) return null;
    const parsed = JSON.parse(saved);
    return parsed.role === "ADMIN" ? { ...parsed, name: "Bharath" } : parsed;
  });
  const [tab, setTab] = useState("dashboard");

  const logout = () => {
    localStorage.removeItem("calibo_auth");
    setAuth(null);
    setTab("dashboard");
  };

  const apiFetch = async (path, options = {}) => {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(auth?.token ? { Authorization: `Bearer ${auth.token}` } : {}),
        ...(options.headers || {}),
      },
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error(`HTTP ${res.status}: Unauthorized or Forbidden`);
    }
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!res.ok) {
      throw new Error((data && data.message) || (typeof data === "string" ? data : "Request failed"));
    }
    return data;
  };

  if (!auth) {
    return (
      <LoginScreen
        onLogin={(data) => {
          const updated = data.role === "ADMIN" ? { ...data, name: "Bharath" } : data;
          localStorage.setItem("calibo_auth", JSON.stringify(updated));
          setAuth(updated);
        }}
      />
    );
  }

  const rc = ROLE_COLORS[auth.role] || ROLE_COLORS.ADMIN;
  const initials = (auth.name || "U")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div style={styles.shell}>
      <div style={styles.bgGlowTop} />
      <div style={styles.bgGlowBottom} />

      <aside style={styles.sidebar}>
        <div>
          <div style={styles.brandRow}>
            <div style={styles.brandIcon}>C</div>
            <div>
              <h2 style={styles.logo}>CALIBO</h2>
              <div style={styles.logoSub}>ATTENDANCE OS</div>
            </div>
          </div>

          <div style={styles.profileCard}>
            <div style={styles.avatar}>{initials}</div>
            <div style={{ overflow: "hidden" }}>
              <div style={styles.profileName}>{auth.name}</div>
              <span
                style={{
                  display: "inline-block",
                  marginTop: 4,
                  padding: "2px 8px",
                  borderRadius: 999,
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.06em",
                  background: rc.bg,
                  color: rc.text,
                  border: `1px solid ${rc.border}`,
                }}
              >
                {auth.role}
              </span>
            </div>
          </div>

          <div style={styles.navLabel}>WORKSPACE</div>
          <nav style={styles.nav}>
            <NavItem label="Dashboard" icon="◫" active={tab === "dashboard"} onClick={() => setTab("dashboard")} />
            {auth.role === "ADMIN" && (
              <>
                <NavItem label="Batches & Users" icon="◈" active={tab === "admin-manage"} onClick={() => setTab("admin-manage")} />
                <NavItem label="Leave Approvals" icon="✓" active={tab === "leaves"} onClick={() => setTab("leaves")} />
                <NavItem label="Reports" icon="◧" active={tab === "reports"} onClick={() => setTab("reports")} />
                <NavItem label="Holidays" icon="☀" active={tab === "holidays"} onClick={() => setTab("holidays")} />
                <NavItem label="Audit Logs" icon="☰" active={tab === "audit"} onClick={() => setTab("audit")} />
              </>
            )}
            {auth.role === "TRAINER" && (
              <>
                <NavItem label="Mark Attendance" icon="✎" active={tab === "mark-att"} onClick={() => setTab("mark-att")} />
                <NavItem label="Leave Approvals" icon="✓" active={tab === "leaves"} onClick={() => setTab("leaves")} />
                <NavItem label="Batch Reports" icon="◧" active={tab === "reports"} onClick={() => setTab("reports")} />
                <NavItem label="Audit Logs" icon="☰" active={tab === "audit"} onClick={() => setTab("audit")} />
              </>
            )}
            {auth.role === "LEARNER" && (
              <>
                <NavItem label="My Attendance" icon="◷" active={tab === "my-att"} onClick={() => setTab("my-att")} />
                <NavItem label="Apply / My Leaves" icon="✉" active={tab === "my-leaves"} onClick={() => setTab("my-leaves")} />
              </>
            )}
            <NavItem label="Notifications" icon="🔔" active={tab === "notifications"} onClick={() => setTab("notifications")} />
            <NavItem label="Security" icon="🔒" active={tab === "security"} onClick={() => setTab("security")} />
          </nav>
        </div>

        <button style={styles.logoutBtn} onClick={logout}>
          <span>⎋</span> Sign Out
        </button>
      </aside>

      <main style={styles.main}>
        {tab === "dashboard" && <Dashboard auth={auth} apiFetch={apiFetch} />}
        {tab === "admin-manage" && <AdminManage apiFetch={apiFetch} />}
        {tab === "mark-att" && <TrainerAttendance apiFetch={apiFetch} />}
        {tab === "leaves" && <LeaveApprovals apiFetch={apiFetch} />}
        {tab === "reports" && <ReportsView auth={auth} apiFetch={apiFetch} />}
        {tab === "holidays" && <HolidaysView auth={auth} apiFetch={apiFetch} />}
        {tab === "audit" && <AuditLogsView apiFetch={apiFetch} />}
        {tab === "notifications" && <NotificationsView apiFetch={apiFetch} />}
        {tab === "security" && <SecurityView apiFetch={apiFetch} />}
        {tab === "my-att" && <LearnerAttendance apiFetch={apiFetch} />}
        {tab === "my-leaves" && <LearnerLeaves apiFetch={apiFetch} />}
      </main>
    </div>
  );
}

function NavItem({ label, icon, active, onClick }) {
  return (
    <button style={active ? styles.navActive : styles.navBtn} onClick={onClick}>
      <span style={{ fontSize: 15, opacity: active ? 1 : 0.7 }}>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState("admin@calibo.com");
  const [password, setPassword] = useState("admin123");
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setMsg("");
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) throw new Error("Invalid email or password");
      onLogin(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const forgotPassword = async () => {
    if (!email) {
      setError("Enter your email first to reset password");
      return;
    }
    setError("");
    setMsg("");
    try {
      const res = await fetch(`${API_BASE}/api/auth/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Reset failed");
      setMsg(data.message);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div style={styles.loginWrap}>
      <div style={styles.bgGlowTop} />
      <div style={styles.bgGlowBottom} />

      <form onSubmit={submit} style={styles.loginCard}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 6 }}>
          <div style={styles.brandIconLg}>C</div>
          <div>
            <h2 style={{ margin: 0, color: "#f8fafc", fontSize: 22, letterSpacing: "-0.02em" }}>
              CALIBO Portal
            </h2>
            <p style={{ margin: 0, color: "#94a3b8", fontSize: 13 }}>
              Attendance &amp; Leave Management
            </p>
          </div>
        </div>

        {error && <div style={styles.errBox}>{error}</div>}
        {msg && <div style={styles.okBox}>{msg}</div>}

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Email Address</label>
          <input
            style={styles.input}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@calibo.com"
            required
          />
        </div>

        <div style={styles.fieldGroup}>
          <label style={styles.label}>Password</label>
          <input
            style={styles.input}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </div>

        <button style={styles.primaryBtn} type="submit" disabled={loading}>
          {loading ? "Signing In..." : "Sign In to Workspace →"}
        </button>

        <button
          type="button"
          onClick={forgotPassword}
          style={{ background: "transparent", border: "none", color: "#a5b4fc", fontSize: 13, cursor: "pointer", textAlign: "right" }}
        >
          Forgot password?
        </button>

        <div style={styles.demoBox}>
          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "#94a3b8", marginBottom: 8 }}>
            QUICK DEMO ACCESS
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button type="button" onClick={() => { setEmail("admin@calibo.com"); setPassword("admin123"); }} style={styles.demoPill}>Admin</button>
            <button type="button" onClick={() => { setEmail("trainer@calibo.com"); setPassword("trainer123"); }} style={styles.demoPill}>Trainer</button>
            <button type="button" onClick={() => { setEmail("learner@calibo.com"); setPassword("learner123"); }} style={styles.demoPill}>Learner</button>
          </div>
        </div>
      </form>
    </div>
  );
}

function PageHeader({ title, subtitle, action }) {
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap", marginBottom: 28 }}>
      <div>
        <h1 style={styles.pageTitle}>{title}</h1>
        {subtitle && <p style={styles.pageSubtitle}>{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

function Dashboard({ auth, apiFetch }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    setData(null);
    setErr("");
    if (auth.role === "ADMIN") {
      apiFetch("/api/admin/dashboard").then(setData).catch((e) => setErr(e.message));
    } else if (auth.role === "TRAINER") {
      apiFetch("/api/trainer/batches").then((batches) => setData({ batches })).catch((e) => setErr(e.message));
    } else {
      apiFetch("/api/learner/dashboard").then(setData).catch((e) => setErr(e.message));
    }
  }, [auth.role]);

  if (err) return <div style={styles.errBox}>{err}</div>;
  if (!data) return <div style={styles.loadingText}>Loading workspace metrics...</div>;

  if (auth.role === "ADMIN") {
    return (
      <div>
        <PageHeader title="Command Center" subtitle="Real-time overview across learners, trainers, and batches" />
        <div style={styles.grid}>
          <StatCard title="Total Learners" value={data.totalLearners} accent="#6366f1" icon="◉" />
          <StatCard title="Active Trainers" value={data.totalTrainers} accent="#10b981" icon="◆" />
          <StatCard title="Training Batches" value={data.totalBatches} accent="#0ea5e9" icon="◫" />
          <StatCard title="Attendance Today" value={`${data.todayAttendancePercentage}%`} accent="#f59e0b" icon="★" />
        </div>
      </div>
    );
  }

  if (auth.role === "TRAINER") {
    const batches = Array.isArray(data.batches) ? data.batches : [];
    return (
      <div>
        <PageHeader title="Trainer Workspace" subtitle="Track your assigned batches and daily schedules" />
        <div style={styles.grid}>
          <StatCard title="Assigned Batches" value={batches.length} accent="#10b981" icon="◫" />
        </div>
        <div style={styles.tableCard}>
          <div style={styles.cardHeader}>Your Active Batches</div>
          <table style={styles.table}>
            <thead>
              <tr><th>Code</th><th>Batch Name</th><th>Start Date</th><th>End Date</th></tr>
            </thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id}>
                  <td><strong style={{ color: "#a5b4fc" }}>{b.batchCode}</strong></td>
                  <td>{b.batchName}</td>
                  <td>{b.startDate}</td>
                  <td>{b.endDate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="My Overview" subtitle="Your attendance percentage and leave summary" />
      <div style={styles.grid}>
        <StatCard title="Overall Attendance" value={`${data.attendancePercentage}%`} accent="#6366f1" icon="★" />
        <StatCard title="Present / Late" value={`${data.presentCount} / ${data.lateCount}`} accent="#10b981" icon="✓" />
        <StatCard title="Total Absent" value={data.absentCount} accent="#ef4444" icon="✕" />
        <StatCard title="Pending Leaves" value={data.pendingLeaves} accent="#f59e0b" icon="◷" />
      </div>
    </div>
  );
}

function AdminManage({ apiFetch }) {
  const [users, setUsers] = useState([]);
  const [batches, setBatches] = useState([]);
  const [uForm, setUForm] = useState({ name: "", email: "", password: "", role: "LEARNER", studentOrEmpId: "" });
  const [bForm, setBForm] = useState({ batchCode: "", batchName: "", startDate: "", endDate: "", trainerId: "" });
  const [assign, setAssign] = useState({ batchId: "", learnerId: "" });
  const [multiTrainer, setMultiTrainer] = useState({ batchId: "", trainerId: "" });
  const [transfer, setTransfer] = useState({ learnerId: "", newBatchId: "" });

  const load = () => {
    apiFetch("/api/admin/users").then((d) => setUsers(Array.isArray(d) ? d : [])).catch(() => {});
    apiFetch("/api/admin/batches").then((d) => setBatches(Array.isArray(d) ? d : [])).catch(() => {});
  };
  useEffect(load, []);

  const createUser = async (e) => {
    e.preventDefault();
    await apiFetch("/api/admin/users", { method: "POST", body: JSON.stringify(uForm) });
    setUForm({ name: "", email: "", password: "", role: "LEARNER", studentOrEmpId: "" });
    load();
  };

  const createBatch = async (e) => {
    e.preventDefault();
    await apiFetch("/api/admin/batches", { method: "POST", body: JSON.stringify(bForm) });
    setBForm({ batchCode: "", batchName: "", startDate: "", endDate: "", trainerId: "" });
    load();
  };

  const assignLearner = async (e) => {
    e.preventDefault();
    await apiFetch(`/api/admin/batches/${assign.batchId}/learners`, {
      method: "POST",
      body: JSON.stringify({ learnerId: Number(assign.learnerId) }),
    });
    alert("Learner assigned!");
  };

  const assignExtraTrainer = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/admin/batches/${multiTrainer.batchId}/trainers`, {
        method: "POST",
        body: JSON.stringify({ trainerId: Number(multiTrainer.trainerId) }),
      });
      alert("Additional trainer assigned to batch!");
    } catch (err) {
      alert(err.message);
    }
  };

  const transferLearner = async (e) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/admin/learners/${transfer.learnerId}/transfer`, {
        method: "POST",
        body: JSON.stringify({ newBatchId: Number(transfer.newBatchId) }),
      });
      alert("Learner transferred and history preserved!");
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div>
      <PageHeader title="Batches & Users" subtitle="Create accounts, manage cohorts, assign multiple trainers, and transfer learners" />
      <div style={styles.twoCol}>
        <form onSubmit={createUser} style={styles.card}>
          <div style={styles.sectionTitle}>Create User</div>
          <input style={styles.input} placeholder="Full Name" value={uForm.name} onChange={(e) => setUForm({ ...uForm, name: e.target.value })} required />
          <input style={styles.input} placeholder="Email" value={uForm.email} onChange={(e) => setUForm({ ...uForm, email: e.target.value })} required />
          <input style={styles.input} placeholder="Password" type="password" value={uForm.password} onChange={(e) => setUForm({ ...uForm, password: e.target.value })} required />
          <input style={styles.input} placeholder="ID (e.g. 238T1A0540)" value={uForm.studentOrEmpId} onChange={(e) => setUForm({ ...uForm, studentOrEmpId: e.target.value })} required />
          <select style={styles.input} value={uForm.role} onChange={(e) => setUForm({ ...uForm, role: e.target.value })}>
            <option value="LEARNER">LEARNER</option>
            <option value="TRAINER">TRAINER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <button style={styles.primaryBtn}>Add User</button>
        </form>

        <form onSubmit={createBatch} style={styles.card}>
          <div style={styles.sectionTitle}>Create Batch</div>
          <input style={styles.input} placeholder="Batch Code" value={bForm.batchCode} onChange={(e) => setBForm({ ...bForm, batchCode: e.target.value })} required />
          <input style={styles.input} placeholder="Batch Name" value={bForm.batchName} onChange={(e) => setBForm({ ...bForm, batchName: e.target.value })} required />
          <div style={{ display: "flex", gap: 10 }}>
            <input style={styles.input} type="date" value={bForm.startDate} onChange={(e) => setBForm({ ...bForm, startDate: e.target.value })} required />
            <input style={styles.input} type="date" value={bForm.endDate} onChange={(e) => setBForm({ ...bForm, endDate: e.target.value })} required />
          </div>
          <select style={styles.input} value={bForm.trainerId} onChange={(e) => setBForm({ ...bForm, trainerId: e.target.value })}>
            <option value="">-- Select Lead Trainer --</option>
            {users.filter((u) => u.role === "TRAINER").map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button style={styles.primaryBtn}>Create Batch</button>
        </form>
      </div>

      <form onSubmit={assignLearner} style={{ ...styles.card, marginTop: 20 }}>
        <div style={styles.sectionTitle}>Assign Learner to Batch</div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <select style={{ ...styles.input, flex: 1, minWidth: 200 }} value={assign.batchId} onChange={(e) => setAssign({ ...assign, batchId: e.target.value })} required>
            <option value="">-- Select Batch --</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode} - {b.batchName}</option>)}
          </select>
          <select style={{ ...styles.input, flex: 1, minWidth: 200 }} value={assign.learnerId} onChange={(e) => setAssign({ ...assign, learnerId: e.target.value })} required>
            <option value="">-- Select Learner --</option>
            {users.filter((u) => u.role === "LEARNER").map((l) => <option key={l.id} value={l.id}>{l.name} ({l.studentOrEmpId})</option>)}
          </select>
          <button style={{ ...styles.primaryBtn, whiteSpace: "nowrap" }}>Assign Learner</button>
        </div>
      </form>

      <div style={{ ...styles.twoCol, marginTop: 20 }}>
        <form onSubmit={assignExtraTrainer} style={styles.card}>
          <div style={styles.sectionTitle}>Assign Additional Trainer (Multi-Trainer)</div>
          <select style={styles.input} value={multiTrainer.batchId} onChange={(e) => setMultiTrainer({ ...multiTrainer, batchId: e.target.value })} required>
            <option value="">-- Select Batch --</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode} - {b.batchName}</option>)}
          </select>
          <select style={styles.input} value={multiTrainer.trainerId} onChange={(e) => setMultiTrainer({ ...multiTrainer, trainerId: e.target.value })} required>
            <option value="">-- Select Trainer --</option>
            {users.filter((u) => u.role === "TRAINER").map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <button style={styles.secondaryBtn}>Add Co-Trainer</button>
        </form>

        <form onSubmit={transferLearner} style={styles.card}>
          <div style={styles.sectionTitle}>Transfer Learner (Preserve History)</div>
          <select style={styles.input} value={transfer.learnerId} onChange={(e) => setTransfer({ ...transfer, learnerId: e.target.value })} required>
            <option value="">-- Select Learner --</option>
            {users.filter((u) => u.role === "LEARNER").map((l) => <option key={l.id} value={l.id}>{l.name} ({l.studentOrEmpId})</option>)}
          </select>
          <select style={styles.input} value={transfer.newBatchId} onChange={(e) => setTransfer({ ...transfer, newBatchId: e.target.value })} required>
            <option value="">-- New Target Batch --</option>
            {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode} - {b.batchName}</option>)}
          </select>
          <button style={styles.secondaryBtn}>Transfer Learner</button>
        </form>
      </div>
    </div>
  );
}

function TrainerAttendance({ apiFetch }) {
  const [batches, setBatches] = useState([]);
  const [batchId, setBatchId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [learners, setLearners] = useState([]);
  const [statuses, setStatuses] = useState({});

  useEffect(() => {
    apiFetch("/api/trainer/batches").then((list) => {
      const arr = Array.isArray(list) ? list : [];
      setBatches(arr);
      if (arr.length) setBatchId(String(arr[0].id));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!batchId) return;
    Promise.all([
      apiFetch(`/api/trainer/batches/${batchId}/learners`),
      apiFetch(`/api/attendance?batchId=${batchId}&date=${date}`),
    ]).then(([lList, existing]) => {
      const lArr = Array.isArray(lList) ? lList : [];
      const eArr = Array.isArray(existing) ? existing : [];
      setLearners(lArr);
      const map = {};
      lArr.forEach((l) => (map[l.id] = "PRESENT"));
      eArr.forEach((e) => { if (e.learner?.id) map[e.learner.id] = e.status; });
      setStatuses(map);
    }).catch(() => {});
  }, [batchId, date]);

  const save = async () => {
    const records = Object.entries(statuses).map(([learnerId, status]) => ({
      learnerId: Number(learnerId),
      status,
    }));
    await apiFetch("/api/attendance/bulk", {
      method: "POST",
      body: JSON.stringify({ batchId: Number(batchId), attendanceDate: date, records }),
    });
    alert("Attendance saved!");
  };

  return (
    <div>
      <PageHeader title="Mark Attendance" subtitle="Record daily presence, tardiness, or approved leave" />
      <div style={{ display: "flex", gap: 12, marginBottom: 20, maxWidth: 540 }}>
        <select style={styles.input} value={batchId} onChange={(e) => setBatchId(e.target.value)}>
          {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode} - {b.batchName}</option>)}
        </select>
        <input style={styles.input} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </div>

      <div style={styles.tableCard}>
        <table style={styles.table}>
          <thead>
            <tr><th>ID</th><th>Learner Name</th><th>Status</th></tr>
          </thead>
          <tbody>
            {learners.map((l) => (
              <tr key={l.id}>
                <td style={{ color: "#94a3b8" }}>{l.studentOrEmpId}</td>
                <td><strong>{l.name}</strong></td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {["PRESENT", "ABSENT", "LATE", "ON_LEAVE"].map((st) => {
                      const active = statuses[l.id] === st;
                      const cs = STATUS_STYLE[st];
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatuses({ ...statuses, [l.id]: st })}
                          style={{
                            padding: "6px 12px",
                            borderRadius: 999,
                            fontSize: 11,
                            fontWeight: 700,
                            border: `1px solid ${active ? cs.border : "rgba(148,163,184,0.2)"}`,
                            background: active ? cs.bg : "rgba(15,23,42,0.5)",
                            color: active ? cs.text : "#94a3b8",
                            cursor: "pointer",
                          }}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button style={{ ...styles.primaryBtn, marginTop: 20 }} onClick={save}>Save Attendance Sheet</button>
    </div>
  );
}

function LeaveApprovals({ apiFetch }) {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  const load = () => {
    setLoading(true);
    setErr("");
    apiFetch("/api/leave/pending")
      .then((data) => setList(Array.isArray(data) ? data : []))
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const decide = async (id, status) => {
    const reviewerRemarks = prompt("Enter approval/rejection remarks:") || "";
    try {
      await apiFetch(`/api/leave/${id}/decision`, {
        method: "PATCH",
        body: JSON.stringify({ status, reviewerRemarks }),
      });
      load();
    } catch (e) {
      alert("Error: " + e.message);
    }
  };

  return (
    <div>
      <PageHeader title="Leave Approvals" subtitle="Review and action pending learner leave requests" />
      {err && <div style={styles.errBox}>{err}</div>}
      {loading ? (
        <div style={styles.loadingText}>Loading pending requests...</div>
      ) : list.length === 0 ? (
        <div style={styles.emptyCard}>
          <div style={{ fontSize: 28, marginBottom: 8 }}>✓</div>
          <div style={{ fontWeight: 600, color: "#e2e8f0" }}>All caught up!</div>
          <div style={{ color: "#94a3b8", fontSize: 14, marginTop: 4 }}>No pending leave requests right now.</div>
        </div>
      ) : (
        <div style={styles.tableCard}>
          <table style={styles.table}>
            <thead>
              <tr><th>Learner</th><th>Batch</th><th>Dates</th><th>Type</th><th>Remarks</th><th>Decision</th></tr>
            </thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.learnerName}</strong> <span style={{ color: "#64748b", fontSize: 12 }}>({l.studentId})</span></td>
                  <td>{l.batchName}</td>
                  <td>{l.fromDate} → {l.toDate}</td>
                  <td><StatusBadge label={l.leaveType} /></td>
                  <td style={{ color: "#cbd5e1" }}>{l.remarks}</td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => decide(l.id, "APPROVED")} style={styles.btnSuccess}>Approve</button>
                      <button onClick={() => decide(l.id, "REJECTED")} style={styles.btnDanger}>Reject</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ReportsView({ auth, apiFetch }) {
  const [subTab, setSubTab] = useState("batch");
  const [batches, setBatches] = useState([]);
  const [learners, setLearners] = useState([]);
  const [batchRows, setBatchRows] = useState([]);

  const [selectedBatch, setSelectedBatch] = useState("");
  const [dailyDate, setDailyDate] = useState(new Date().toISOString().slice(0, 10));
  const [dailyData, setDailyData] = useState(null);

  const [monthInput, setMonthInput] = useState(new Date().toISOString().slice(0, 7));
  const [monthlyData, setMonthlyData] = useState(null);

  const [selectedLearner, setSelectedLearner] = useState("");
  const [learnerReport, setLearnerReport] = useState(null);

  useEffect(() => {
    apiFetch("/api/reports/batch").then((d) => setBatchRows(Array.isArray(d) ? d : [])).catch(() => {});
    const batchEndpoint = auth.role === "TRAINER" ? "/api/trainer/batches" : "/api/admin/batches";
    apiFetch(batchEndpoint).then((d) => {
      const arr = Array.isArray(d) ? d : [];
      setBatches(arr);
      if (arr.length) setSelectedBatch(String(arr[0].id));
    }).catch(() => {});
    if (auth.role === "ADMIN") {
      apiFetch("/api/admin/learners").then((d) => {
        const arr = Array.isArray(d) ? d : [];
        setLearners(arr);
        if (arr.length) setSelectedLearner(String(arr[0].id));
      }).catch(() => {});
    }
  }, [auth.role]);

  useEffect(() => {
    if (subTab === "daily" && selectedBatch && dailyDate) {
      apiFetch(`/api/reports/daily?batchId=${selectedBatch}&date=${dailyDate}`).then(setDailyData).catch(() => setDailyData(null));
    }
  }, [subTab, selectedBatch, dailyDate]);

  useEffect(() => {
    if (subTab === "monthly" && selectedBatch && monthInput) {
      const [y, m] = monthInput.split("-");
      apiFetch(`/api/reports/monthly?batchId=${selectedBatch}&year=${Number(y)}&month=${Number(m)}`).then(setMonthlyData).catch(() => setMonthlyData(null));
    }
  }, [subTab, selectedBatch, monthInput]);

  useEffect(() => {
    if (subTab === "individual" && selectedLearner) {
      apiFetch(`/api/reports/learner/${selectedLearner}`).then(setLearnerReport).catch(() => setLearnerReport(null));
    }
  }, [subTab, selectedLearner]);

  const handleExport = () => {
    if (subTab === "batch") {
      exportToCSV("calibo-batch-report.csv", ["Batch Code", "Batch Name", "Trainer", "Total Records", "Attendance %"], batchRows.map((r) => [r.batchCode, r.batchName, r.trainerName, r.totalRecords, r.attendancePercentage]));
    } else if (subTab === "daily" && dailyData?.records) {
      exportToCSV(`calibo-daily-report-${dailyDate}.csv`, ["ID", "Learner Name", "Status", "Marked By"], dailyData.records.map((r) => [r.studentOrEmpId, r.name, r.status, r.markedBy]));
    } else if (subTab === "monthly" && monthlyData?.summaries) {
      exportToCSV(`calibo-monthly-report-${monthInput}.csv`, ["ID", "Learner Name", "Working Days", "Present", "Late", "Absent", "On Leave", "Attendance %"], monthlyData.summaries.map((r) => [r.studentOrEmpId, r.name, r.totalWorkingDays, r.presentDays, r.lateDays, r.absentDays, r.approvedLeaveDays, r.attendancePercentage]));
    }
  };

  return (
    <div>
      <PageHeader
        title="Attendance Reports"
        subtitle="Batch-wise, daily, monthly, and individual learner analytics with CSV export"
        action={<button style={styles.secondaryBtn} onClick={handleExport}>↓ Export CSV</button>}
      />

      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {[
          { key: "batch", label: "Batch Summary" },
          { key: "daily", label: "Daily Report" },
          { key: "monthly", label: "Monthly Report" },
          ...(auth.role === "ADMIN" ? [{ key: "individual", label: "Individual Learner" }] : []),
        ].map((t) => (
          <button key={t.key} type="button" onClick={() => setSubTab(t.key)} style={subTab === t.key ? styles.tabBtnActive : styles.tabBtn}>
            {t.label}
          </button>
        ))}
      </div>

      {subTab === "batch" && (
        <div style={styles.tableCard}>
          <table style={styles.table}>
            <thead><tr><th>Code</th><th>Batch Name</th><th>Trainer</th><th>Records</th><th>Attendance %</th></tr></thead>
            <tbody>
              {batchRows.map((r) => (
                <tr key={r.batchId}>
                  <td><strong style={{ color: "#a5b4fc" }}>{r.batchCode}</strong></td>
                  <td>{r.batchName}</td>
                  <td>{r.trainerName}</td>
                  <td>{r.totalRecords}</td>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <div style={styles.progressTrack}><div style={{ ...styles.progressFill, width: `${Math.min(100, Number(r.attendancePercentage) || 0)}%` }} /></div>
                      <strong style={{ color: "#34d399" }}>{r.attendancePercentage}%</strong>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {subTab === "daily" && (
        <div>
          <div style={{ display: "flex", gap: 12, marginBottom: 20, maxWidth: 540 }}>
            <select style={styles.input} value={selectedBatch} onChange={(e) => setSelectedBatch(e.target.value)}>
              {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode} - {b.batchName}</option>)}
            </select>
            <input style={styles.input} type="date" value={dailyDate} onChange={(e) => setDailyDate(e.target.value)} />
          </div>
          {dailyData && (
            <>
              <div style={styles.grid}>
                <StatCard title="Present" value={dailyData.present} accent="#10b981" icon="✓" />
                <StatCard title="Absent" value={dailyData.absent} accent="#ef4444" icon="✕" />
                <StatCard title="Late" value={dailyData.late} accent="#f59e0b" icon="◷" />
                <StatCard title="On Leave" value={dailyData.onLeave} accent="#0ea5e9" icon="✉" />
              </div>
              <div style={styles.tableCard}>
                <table style={styles.table}>
                  <thead><tr><th>ID</th><th>Learner Name</th><th>Status</th><th>Marked By</th></tr></thead>
                  <tbody>
                    {(dailyData.records || []).map((r, i) => (
                      <tr key={r.learnerId || i}>
                        <td style={{ color: "#94a3b8" }}>{r.studentOrEmpId}</td>
                        <td><strong>{r.name}</strong></td>
                        <td><StatusBadge label={r.status} /></td>
                        <td style={{ color: "#94a3b8" }}>{r.markedBy}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {subTab === "monthly" && (
        <div>
          <div style={{ display: "flex", gap: 12, marginBottom: 20, maxWidth: 540 }}>
            <select style={styles.input} value={selectedBatch} onChange={(e) => setSelectedBatch(e.target.value)}>
              {batches.map((b) => <option key={b.id} value={b.id}>{b.batchCode} - {b.batchName}</option>)}
            </select>
            <input style={styles.input} type="month" value={monthInput} onChange={(e) => setMonthInput(e.target.value)} />
          </div>
          <div style={styles.tableCard}>
            <table style={styles.table}>
              <thead><tr><th>ID</th><th>Learner</th><th>Working Days</th><th>Present</th><th>Late</th><th>Absent</th><th>On Leave</th><th>Attendance %</th></tr></thead>
              <tbody>
                {(monthlyData?.summaries || []).map((r) => (
                  <tr key={r.learnerId}>
                    <td style={{ color: "#94a3b8" }}>{r.studentOrEmpId}</td>
                    <td><strong>{r.name}</strong></td>
                    <td>{r.totalWorkingDays}</td>
                    <td style={{ color: "#34d399" }}>{r.presentDays}</td>
                    <td style={{ color: "#fbbf24" }}>{r.lateDays}</td>
                    <td style={{ color: "#f87171" }}>{r.absentDays}</td>
                    <td style={{ color: "#38bdf8" }}>{r.approvedLeaveDays}</td>
                    <td><strong>{r.attendancePercentage}%</strong></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === "individual" && (
        <div>
          <div style={{ maxWidth: 360, marginBottom: 20 }}>
            <select style={styles.input} value={selectedLearner} onChange={(e) => setSelectedLearner(e.target.value)}>
              {learners.map((l) => <option key={l.id} value={l.id}>{l.name} ({l.studentOrEmpId})</option>)}
            </select>
          </div>
          {learnerReport && (
            <>
              <div style={styles.grid}>
                <StatCard title="Attendance %" value={`${learnerReport.attendancePercentage}%`} accent="#6366f1" icon="★" />
                <StatCard title="Present Days" value={learnerReport.presentDays} accent="#10b981" icon="✓" />
                <StatCard title="Absent Days" value={learnerReport.absentDays} accent="#ef4444" icon="✕" />
                <StatCard title="Approved Leave" value={learnerReport.approvedLeaveDays} accent="#0ea5e9" icon="✉" />
              </div>
              <div style={styles.tableCard}>
                <div style={styles.cardHeader}>Attendance History</div>
                <table style={styles.table}>
                  <thead><tr><th>Date</th><th>Status</th><th>Marked By</th></tr></thead>
                  <tbody>
                    {(learnerReport.attendanceHistory || []).map((a) => (
                      <tr key={a.id}><td>{a.attendanceDate}</td><td><StatusBadge label={a.status} /></td><td style={{ color: "#94a3b8" }}>{a.markedBy}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function HolidaysView({ auth, apiFetch }) {
  const [holidays, setHolidays] = useState([]);
  const [form, setForm] = useState({ holidayDate: "", name: "", description: "" });
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    setErr("");
    apiFetch("/api/holidays")
      .then((d) => setHolidays(Array.isArray(d) ? d : []))
      .catch((e) => {
        setHolidays([]);
        setErr(e.message || "Failed to load holidays. Make sure the backend restarted.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const add = async (e) => {
    e.preventDefault();
    setErr("");
    try {
      await apiFetch("/api/holidays", { method: "POST", body: JSON.stringify(form) });
      setForm({ holidayDate: "", name: "", description: "" });
      load();
    } catch (error) {
      setErr(error.message);
    }
  };

  const remove = async (id) => {
    setErr("");
    try {
      await apiFetch(`/api/holidays/${id}`, { method: "DELETE" });
      load();
    } catch (error) {
      setErr(error.message);
    }
  };

  return (
    <div>
      <PageHeader title="Holiday Management" subtitle="Academy holidays excluded from countable working days" />
      {err && <div style={{ ...styles.errBox, marginBottom: 16 }}>{err}</div>}
      {auth?.role === "ADMIN" && (
        <form onSubmit={add} style={{ ...styles.card, maxWidth: 540, marginBottom: 24 }}>
          <div style={styles.sectionTitle}>Add Holiday</div>
          <input style={styles.input} type="date" value={form.holidayDate} onChange={(e) => setForm({ ...form, holidayDate: e.target.value })} required />
          <input style={styles.input} placeholder="Holiday Name (e.g. Republic Day)" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input style={styles.input} placeholder="Description (optional)" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button style={styles.primaryBtn}>Add Holiday</button>
        </form>
      )}
      <div style={styles.tableCard}>
        {loading ? (
          <div style={styles.loadingText}>Loading holidays...</div>
        ) : (
          <table style={styles.table}>
            <thead>
              <tr>
                <th>Date</th>
                <th>Holiday</th>
                <th>Description</th>
                {auth?.role === "ADMIN" && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {holidays.length === 0 ? (
                <tr>
                  <td colSpan={auth?.role === "ADMIN" ? 4 : 3} style={{ color: "#94a3b8", textAlign: "center", padding: 24 }}>
                    No holidays added yet.
                  </td>
                </tr>
              ) : (
                holidays.map((h) => (
                  <tr key={h.id}>
                    <td><strong>{h.holidayDate}</strong></td>
                    <td>{h.name}</td>
                    <td style={{ color: "#94a3b8" }}>{h.description || "-"}</td>
                    {auth?.role === "ADMIN" && (
                      <td><button style={styles.btnDanger} onClick={() => remove(h.id)}>Delete</button></td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function AuditLogsView({ apiFetch }) {
  const [logs, setLogs] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    setErr("");
    apiFetch("/api/audit-logs")
      .then((d) => setLogs(Array.isArray(d) ? d : []))
      .catch((e) => {
        setLogs([]);
        setErr(e.message || "Failed to load audit logs.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="Attendance Audit Log" subtitle="Track attendance corrections, timestamps, and who made changes" />
      {err && <div style={{ ...styles.errBox, marginBottom: 16 }}>{err}</div>}
      <div style={styles.tableCard}>
        {loading ? (
          <div style={styles.loadingText}>Loading audit logs...</div>
        ) : (
          <table style={styles.table}>
            <thead><tr><th>Date</th><th>Learner ID</th><th>Old Status</th><th>New Status</th><th>Changed By</th><th>Reason</th></tr></thead>
            <tbody>
              {logs.length === 0 ? (
                <tr><td colSpan={6} style={{ color: "#94a3b8", textAlign: "center", padding: 24 }}>No audit corrections recorded yet.</td></tr>
              ) : logs.map((l) => (
                <tr key={l.id}>
                  <td>{l.attendanceDate}</td>
                  <td>{l.learnerId}</td>
                  <td><StatusBadge label={l.oldStatus || "NONE"} /></td>
                  <td><StatusBadge label={l.newStatus} /></td>
                  <td>{l.changedBy}</td>
                  <td style={{ color: "#94a3b8" }}>{l.reason || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function NotificationsView({ apiFetch }) {
  const [list, setList] = useState([]);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    setLoading(true);
    setErr("");
    apiFetch("/api/notifications/my")
      .then((d) => setList(Array.isArray(d) ? d : []))
      .catch((e) => {
        setList([]);
        setErr(e.message || "Failed to load notifications. Make sure the backend restarted.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const markRead = async (id) => {
    setErr("");
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      load();
    } catch (error) {
      setErr(error.message);
    }
  };

  return (
    <div>
      <PageHeader title="Notifications" subtitle="Leave approvals, batch transfers, and system updates" />
      {err && <div style={{ ...styles.errBox, marginBottom: 16 }}>{err}</div>}
      {loading ? (
        <div style={styles.loadingText}>Loading notifications...</div>
      ) : list.length === 0 ? (
        <div style={styles.emptyCard}>No notifications yet.</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {list.map((n) => (
            <div key={n.id} style={{ ...styles.card, flexDirection: "row", justifyContent: "space-between", alignItems: "center", opacity: n.read ? 0.65 : 1 }}>
              <div>
                <div style={{ fontWeight: 600, color: "#f8fafc" }}>{n.message}</div>
                <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 4 }}>{n.createdAt}</div>
              </div>
              {!n.read && <button style={styles.secondaryBtn} onClick={() => markRead(n.id)}>Mark Read</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function SecurityView({ apiFetch }) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const res = await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      setMsg(res.message);
      setOldPassword("");
      setNewPassword("");
    } catch (error) {
      setErr(error.message);
    }
  };

  return (
    <div>
      <PageHeader title="Account Security" subtitle="Update your password securely" />
      <form onSubmit={submit} style={{ ...styles.card, maxWidth: 440 }}>
        {err && <div style={styles.errBox}>{err}</div>}
        {msg && <div style={styles.okBox}>{msg}</div>}
        <input style={styles.input} type="password" placeholder="Current Password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} required />
        <input style={styles.input} type="password" placeholder="New Password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
        <button style={styles.primaryBtn}>Change Password</button>
      </form>
    </div>
  );
}

function LearnerAttendance({ apiFetch }) {
  const [rows, setRows] = useState([]);
  const [viewDate, setViewDate] = useState(() => new Date());

  useEffect(() => {
    apiFetch("/api/learner/attendance").then((d) => setRows(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  const byDate = {};
  rows.forEach((r) => { if (r.attendanceDate) byDate[r.attendanceDate] = r.status; });

  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const monthName = viewDate.toLocaleString("default", { month: "long", year: "numeric" });
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  const handleExport = () => {
    exportToCSV("my-attendance-history.csv", ["Date", "Batch", "Status", "Marked By"], rows.map((r) => [r.attendanceDate, r.batch?.batchName || "", r.status, r.markedBy || ""]));
  };

  return (
    <div>
      <PageHeader
        title="My Attendance"
        subtitle="Monthly color-coded calendar and session log"
        action={<button style={styles.secondaryBtn} onClick={handleExport} disabled={rows.length === 0}>↓ Export CSV</button>}
      />

      <div style={{ ...styles.card, marginBottom: 24 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <button style={styles.iconBtn} onClick={() => setViewDate(new Date(year, month - 1, 1))}>←</button>
            <strong style={{ fontSize: 16, minWidth: 150, textAlign: "center" }}>{monthName}</strong>
            <button style={styles.iconBtn} onClick={() => setViewDate(new Date(year, month + 1, 1))}>→</button>
          </div>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 12, color: "#cbd5e1" }}>
            <LegendDot color="#10b981" label="Present" />
            <LegendDot color="#ef4444" label="Absent" />
            <LegendDot color="#f59e0b" label="Late" />
            <LegendDot color="#0ea5e9" label="On Leave" />
            <LegendDot color="#475569" label="Holiday / No Record" />
          </div>
        </div>

        <div style={styles.calGrid}>
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} style={styles.calHead}>{d}</div>)}
          {cells.map((day, idx) => {
            if (!day) return <div key={`e-${idx}`} />;
            const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const status = byDate[iso];
            const st = status ? STATUS_STYLE[status] : null;
            return (
              <div
                key={iso}
                title={status ? `${iso}: ${status}` : `${iso}: No record`}
                style={{
                  ...styles.calCell,
                  background: st ? st.bg : "rgba(30, 41, 59, 0.35)",
                  borderColor: st ? st.border : "rgba(148, 163, 184, 0.1)",
                  color: st ? st.text : "#94a3b8",
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 14 }}>{day}</div>
                <div style={{ fontSize: 9, fontWeight: 700, marginTop: 4 }}>{status ? status.replace("_", " ") : "—"}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div style={styles.tableCard}>
        <div style={styles.cardHeader}>Session Log</div>
        <table style={styles.table}>
          <thead><tr><th>Date</th><th>Batch</th><th>Status</th><th>Marked By</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}><td>{r.attendanceDate}</td><td>{r.batch?.batchName}</td><td><StatusBadge label={r.status} /></td><td style={{ color: "#94a3b8" }}>{r.markedBy}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LegendDot({ color, label }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
      <span style={{ width: 10, height: 10, borderRadius: 99, background: color, display: "inline-block" }} />
      {label}
    </span>
  );
}

function LearnerLeaves({ apiFetch }) {
  const [leaves, setLeaves] = useState([]);
  const [form, setForm] = useState({ fromDate: "", toDate: "", leaveType: "FULL_DAY", remarks: "", documentUrl: "" });

  const load = () => {
    apiFetch("/api/learner/leaves").then((d) => setLeaves(Array.isArray(d) ? d : [])).catch(() => {});
  };
  useEffect(load, []);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await apiFetch("/api/leave/extended", {
        method: "POST",
        body: JSON.stringify(form),
      });
      setForm({ fromDate: "", toDate: "", leaveType: "FULL_DAY", remarks: "", documentUrl: "" });
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const cancelLeave = async (id) => {
    if (!confirm("Cancel this pending leave request?")) return;
    try {
      await apiFetch(`/api/leave/${id}`, { method: "DELETE" });
      load();
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  return (
    <div>
      <PageHeader title="Apply for Leave" subtitle="Full-day/half-day leave, supporting document link, and overlap protection" />
      <form onSubmit={submit} style={{ ...styles.card, maxWidth: 540, marginBottom: 28 }}>
        <div style={styles.sectionTitle}>New Leave Application</div>
        <div style={{ display: "flex", gap: 10 }}>
          <input style={styles.input} type="date" value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} required />
          <input style={styles.input} type="date" value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} required />
        </div>
        <select style={styles.input} value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
          <option value="FULL_DAY">FULL_DAY</option>
          <option value="HALF_DAY">HALF_DAY</option>
          <option value="SICK">SICK</option>
          <option value="CASUAL">CASUAL</option>
          <option value="EMERGENCY">EMERGENCY</option>
        </select>
        <input style={styles.input} placeholder="Reason / Remarks" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} required />
        <input style={styles.input} placeholder="Supporting Document URL (Optional - Google Drive / PDF link)" value={form.documentUrl} onChange={(e) => setForm({ ...form, documentUrl: e.target.value })} />
        <button style={styles.primaryBtn}>Submit Leave Request</button>
      </form>

      <div style={styles.tableCard}>
        <div style={styles.cardHeader}>My Leave History</div>
        <table style={styles.table}>
          <thead><tr><th>Dates</th><th>Type</th><th>Reason</th><th>Status</th><th>Reviewer Remarks</th><th>Action</th></tr></thead>
          <tbody>
            {leaves.map((l) => (
              <tr key={l.id}>
                <td>{l.fromDate} → {l.toDate}</td>
                <td>{l.leaveType}</td>
                <td>{l.remarks}</td>
                <td><StatusBadge label={l.status} /></td>
                <td style={{ color: "#94a3b8" }}>{l.reviewerRemarks || "-"}</td>
                <td>{l.status === "PENDING" ? <button onClick={() => cancelLeave(l.id)} style={styles.btnDanger}>Cancel</button> : <span style={{ color: "#64748b", fontSize: 12 }}>—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function StatCard({ title, value, accent = "#6366f1", icon = "◆" }) {
  return (
    <div style={{ ...styles.statCard, borderTop: `3px solid ${accent}` }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div style={{ color: "#94a3b8", fontSize: 13, fontWeight: 500 }}>{title}</div>
        <span style={{ width: 32, height: 32, borderRadius: 10, display: "inline-flex", alignItems: "center", justifyContent: "center", background: `${accent}22`, color: accent, fontSize: 15 }}>{icon}</span>
      </div>
      <div style={{ fontSize: 34, fontWeight: 800, marginTop: 14, color: "#f8fafc", letterSpacing: "-0.03em" }}>{value}</div>
    </div>
  );
}

const styles = {
  shell: { display: "flex", minHeight: "100vh", background: "#070a13", color: "#f8fafc", position: "relative", overflow: "hidden" },
  bgGlowTop: { position: "fixed", top: "-180px", right: "-120px", width: 520, height: 520, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.18) 0%, rgba(99,102,241,0) 70%)", pointerEvents: "none", zIndex: 0 },
  bgGlowBottom: { position: "fixed", bottom: "-200px", left: "120px", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(16,185,129,0.12) 0%, rgba(16,185,129,0) 70%)", pointerEvents: "none", zIndex: 0 },
  sidebar: { width: 264, background: "rgba(11, 16, 32, 0.9)", backdropFilter: "blur(16px)", borderRight: "1px solid rgba(148, 163, 184, 0.1)", padding: "24px 18px", display: "flex", flexDirection: "column", justifyContent: "space-between", position: "relative", zIndex: 1 },
  brandRow: { display: "flex", alignItems: "center", gap: 12, marginBottom: 24, paddingLeft: 4 },
  brandIcon: { width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 18, color: "#fff", boxShadow: "0 6px 18px rgba(99,102,241,0.35)" },
  brandIconLg: { width: 44, height: 44, borderRadius: 12, background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 22, color: "#fff", boxShadow: "0 8px 24px rgba(99,102,241,0.4)" },
  logo: { margin: 0, fontSize: 18, fontWeight: 800, letterSpacing: "0.06em", color: "#f8fafc" },
  logoSub: { fontSize: 9, fontWeight: 700, letterSpacing: "0.14em", color: "#64748b", marginTop: 2 },
  profileCard: { display: "flex", alignItems: "center", gap: 12, padding: 12, borderRadius: 12, background: "rgba(30, 41, 59, 0.45)", border: "1px solid rgba(148, 163, 184, 0.12)", marginBottom: 24 },
  avatar: { width: 38, height: 38, borderRadius: 10, background: "linear-gradient(135deg, #334155 0%, #1e293b 100%)", border: "1px solid rgba(148,163,184,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13, color: "#e2e8f0", flexShrink: 0 },
  profileName: { fontSize: 13, fontWeight: 600, color: "#f1f5f9", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" },
  navLabel: { fontSize: 10, fontWeight: 700, letterSpacing: "0.12em", color: "#64748b", paddingLeft: 10, marginBottom: 10 },
  nav: { display: "flex", flexDirection: "column", gap: 6 },
  navBtn: { display: "flex", alignItems: "center", gap: 10, background: "transparent", color: "#94a3b8", border: "1px solid transparent", textAlign: "left", padding: "11px 12px", borderRadius: 10, cursor: "pointer", fontSize: 14, fontWeight: 500 },
  navActive: { display: "flex", alignItems: "center", gap: 10, background: "linear-gradient(135deg, rgba(99,102,241,0.22) 0%, rgba(139,92,246,0.16) 100%)", color: "#ffffff", border: "1px solid rgba(99,102,241,0.45)", textAlign: "left", padding: "11px 12px", borderRadius: 10, cursor: "pointer", fontSize: 14, fontWeight: 600, boxShadow: "0 4px 14px rgba(99,102,241,0.15)" },
  logoutBtn: { display: "flex", alignItems: "center", justifyContent: "center", gap: 8, background: "rgba(239, 68, 68, 0.1)", color: "#fca5a5", border: "1px solid rgba(239, 68, 68, 0.25)", padding: "10px 12px", borderRadius: 10, cursor: "pointer", fontWeight: 600, fontSize: 13 },
  main: { flex: 1, padding: "36px 42px", position: "relative", zIndex: 1, overflowY: "auto" },
  pageTitle: { margin: 0, fontSize: 30, fontWeight: 800, letterSpacing: "-0.03em", color: "#f8fafc" },
  pageSubtitle: { margin: "6px 0 0", fontSize: 14, color: "#94a3b8" },
  grid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20, marginBottom: 28 },
  twoCol: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 20 },
  statCard: { background: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(12px)", padding: 22, borderRadius: 16, border: "1px solid rgba(148, 163, 184, 0.12)", boxShadow: "0 10px 30px rgba(0,0,0,0.25)" },
  card: { background: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(12px)", padding: 24, borderRadius: 16, border: "1px solid rgba(148, 163, 184, 0.12)", boxShadow: "0 10px 30px rgba(0,0,0,0.25)", display: "flex", flexDirection: "column", gap: 12 },
  tableCard: { background: "rgba(15, 23, 42, 0.7)", backdropFilter: "blur(12px)", borderRadius: 16, border: "1px solid rgba(148, 163, 184, 0.12)", boxShadow: "0 10px 30px rgba(0,0,0,0.25)", overflow: "hidden" },
  cardHeader: { padding: "16px 18px", fontSize: 15, fontWeight: 700, color: "#f1f5f9", borderBottom: "1px solid rgba(148, 163, 184, 0.1)" },
  emptyCard: { background: "rgba(15, 23, 42, 0.6)", border: "1px dashed rgba(148, 163, 184, 0.25)", borderRadius: 16, padding: 48, textAlign: "center", color: "#6ee7b7" },
  sectionTitle: { fontSize: 15, fontWeight: 700, color: "#f1f5f9", marginBottom: 4 },
  table: { width: "100%", borderCollapse: "collapse", textAlign: "left" },
  fieldGroup: { display: "flex", flexDirection: "column", gap: 6 },
  label: { fontSize: 12, fontWeight: 600, color: "#cbd5e1" },
  input: { padding: "11px 14px", borderRadius: 10, border: "1px solid rgba(148, 163, 184, 0.2)", background: "rgba(7, 10, 19, 0.75)", color: "#f8fafc", fontSize: 14, width: "100%" },
  primaryBtn: { background: "linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)", color: "#fff", border: "none", padding: "12px 18px", borderRadius: 10, fontWeight: 600, fontSize: 14, cursor: "pointer", boxShadow: "0 6px 20px rgba(99, 102, 241, 0.35)" },
  secondaryBtn: { background: "rgba(30, 41, 59, 0.8)", color: "#e2e8f0", border: "1px solid rgba(148, 163, 184, 0.25)", padding: "10px 16px", borderRadius: 10, fontWeight: 600, fontSize: 13, cursor: "pointer" },
  tabBtn: { background: "rgba(15, 23, 42, 0.65)", color: "#94a3b8", border: "1px solid rgba(148, 163, 184, 0.18)", padding: "8px 16px", borderRadius: 999, fontWeight: 600, fontSize: 13, cursor: "pointer" },
  tabBtnActive: { background: "rgba(99, 102, 241, 0.22)", color: "#e0e7ff", border: "1px solid rgba(99, 102, 241, 0.5)", padding: "8px 16px", borderRadius: 999, fontWeight: 700, fontSize: 13, cursor: "pointer" },
  iconBtn: { background: "rgba(30, 41, 59, 0.8)", color: "#e2e8f0", border: "1px solid rgba(148, 163, 184, 0.25)", padding: "6px 12px", borderRadius: 8, fontWeight: 700, cursor: "pointer" },
  btnSuccess: { background: "rgba(16, 185, 129, 0.18)", color: "#34d399", border: "1px solid rgba(16, 185, 129, 0.4)", padding: "6px 12px", borderRadius: 8, fontWeight: 600, fontSize: 12, cursor: "pointer" },
  btnDanger: { background: "rgba(239, 68, 68, 0.18)", color: "#f87171", border: "1px solid rgba(239, 68, 68, 0.4)", padding: "6px 12px", borderRadius: 8, fontWeight: 600, fontSize: 12, cursor: "pointer" },
  calGrid: { display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 8, marginTop: 12 },
  calHead: { textAlign: "center", fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", paddingBottom: 6 },
  calCell: { border: "1px solid rgba(148, 163, 184, 0.1)", borderRadius: 10, padding: "10px 6px", textAlign: "center", minHeight: 62, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" },
  loginWrap: { minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#070a13", position: "relative", overflow: "hidden", padding: 20 },
  loginCard: { background: "rgba(15, 23, 42, 0.78)", backdropFilter: "blur(20px)", border: "1px solid rgba(148, 163, 184, 0.16)", boxShadow: "0 24px 60px rgba(0, 0, 0, 0.5)", padding: 36, borderRadius: 20, width: "100%", maxWidth: 420, display: "flex", flexDirection: "column", gap: 16, position: "relative", zIndex: 1 },
  errBox: { background: "rgba(239, 68, 68, 0.14)", border: "1px solid rgba(239, 68, 68, 0.35)", color: "#fca5a5", padding: "12px 14px", borderRadius: 10, fontSize: 13, fontWeight: 500 },
  okBox: { background: "rgba(16, 185, 129, 0.14)", border: "1px solid rgba(16, 185, 129, 0.35)", color: "#6ee7b7", padding: "12px 14px", borderRadius: 10, fontSize: 13, fontWeight: 500 },
  loadingText: { color: "#94a3b8", fontSize: 14, padding: 12 },
  demoBox: { background: "rgba(7, 10, 19, 0.55)", border: "1px solid rgba(148, 163, 184, 0.12)", padding: 14, borderRadius: 12, marginTop: 4 },
  demoPill: { background: "rgba(99, 102, 241, 0.14)", border: "1px solid rgba(99, 102, 241, 0.35)", color: "#c7d2fe", padding: "6px 12px", borderRadius: 999, fontSize: 12, fontWeight: 600, cursor: "pointer" },
  progressTrack: { width: 90, height: 6, borderRadius: 99, background: "rgba(148, 163, 184, 0.18)", overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 99, background: "linear-gradient(90deg, #10b981 0%, #34d399 100%)" },
};