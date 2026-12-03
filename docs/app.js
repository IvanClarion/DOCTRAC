/* ============================================================================
   DoctorTrack — GitHub Pages Web Edition Application Logic
   Full Feature Parity with Java Swing Desktop App + LocalStorage Persistence
   ============================================================================ */

(() => {
    "use strict";

    const STORAGE_KEY = "doctortrack_web_v1";

    const SPECIALIZATIONS = [
        "General Medicine", "Cardiology", "Pediatrics", "Dermatology",
        "Orthopedics", "Neurology", "OB-GYN", "Dental"
    ];

    const SHIFTS = [
        "08:00 AM - 04:00 PM",
        "08:00 AM - 05:00 PM",
        "09:00 AM - 05:00 PM",
        "09:00 AM - 03:00 PM",
        "10:00 AM - 06:00 PM",
        "01:00 PM - 08:00 PM"
    ];

    const TIME_SLOTS = [
        "08:00 AM", "08:30 AM", "09:00 AM", "09:30 AM",
        "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM",
        "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM",
        "03:00 PM", "03:30 PM", "04:00 PM", "04:30 PM",
        "05:00 PM"
    ];

    // Helpers
    const $ = (id) => document.getElementById(id);

    function getTodayISO() {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function formatCurrency(val) {
        const num = Number(val) || 0;
        return "₱" + num.toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
    }

    function escapeHtml(str) {
        return String(str ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function statusBadgeHtml(status) {
        let cls = "badge-neutral";
        if (status === "Available" || status === "Completed") cls = "badge-success";
        else if (status === "In Consultation") cls = "badge-warning";
        else if (status === "Scheduled") cls = "badge-info";
        else if (status === "On Leave" || status === "Cancelled") cls = "badge-danger";
        return `<span class="status-badge ${cls}">${escapeHtml(status)}</span>`;
    }

    // Seed Data matching mysqlschema.sql
    function createInitialSeedData() {
        const today = getTodayISO();
        return {
            nextIds: { doctor: 6, patient: 5, appointment: 5 },
            doctors: [
                { id: 1, fullName: "Dr. Elena Cruz", specialization: "Cardiology", roomNumber: "Room 201", phone: "0917-555-0101", shiftHours: "08:00 AM - 04:00 PM", consultationFee: 850.00, status: "Available" },
                { id: 2, fullName: "Dr. Marco Reyes", specialization: "Pediatrics", roomNumber: "Room 105", phone: "0917-555-0102", shiftHours: "09:00 AM - 05:00 PM", consultationFee: 650.00, status: "Available" },
                { id: 3, fullName: "Dr. Sophia Lim", specialization: "Dermatology", roomNumber: "Room 304", phone: "0917-555-0103", shiftHours: "10:00 AM - 06:00 PM", consultationFee: 750.00, status: "In Consultation" },
                { id: 4, fullName: "Dr. Rafael Mendoza", specialization: "General Medicine", roomNumber: "Room 101", phone: "0917-555-0104", shiftHours: "08:00 AM - 05:00 PM", consultationFee: 500.00, status: "Available" },
                { id: 5, fullName: "Dr. Hannah Villanueva", specialization: "Orthopedics", roomNumber: "Room 210", phone: "0917-555-0105", shiftHours: "09:00 AM - 03:00 PM", consultationFee: 900.00, status: "On Leave" }
            ],
            patients: [
                { id: 1, fullName: "Juan Dela Cruz", age: 42, gender: "Male", bloodType: "O+", phone: "0918-222-3301", medicalNotes: "Mild hypertension, annual ECG monitoring" },
                { id: 2, fullName: "Maria Clara Santos", age: 8, gender: "Female", bloodType: "A+", phone: "0918-222-3302", medicalNotes: "Routine pediatric wellness & vaccination" },
                { id: 3, fullName: "Carlos Tan", age: 29, gender: "Male", bloodType: "B+", phone: "0918-222-3303", medicalNotes: "Allergic to penicillin; skin rash consultation" },
                { id: 4, fullName: "Angela Ramos", age: 35, gender: "Female", bloodType: "AB+", phone: "0918-222-3304", medicalNotes: "Migraine & general physical check-up" }
            ],
            appointments: [
                { id: 1, doctorId: 1, patientId: 1, appointmentDate: today, appointmentTime: "09:00 AM", reason: "Blood pressure review & ECG check-up", status: "Scheduled" },
                { id: 2, doctorId: 2, patientId: 2, appointmentDate: today, appointmentTime: "10:30 AM", reason: "Pediatric wellness check-up", status: "In Consultation" },
                { id: 3, doctorId: 3, patientId: 3, appointmentDate: today, appointmentTime: "01:30 PM", reason: "Dermatology skin rash evaluation", status: "Scheduled" },
                { id: 4, doctorId: 4, patientId: 4, appointmentDate: today, appointmentTime: "08:30 AM", reason: "General wellness & migraine follow-up", status: "Completed" }
            ]
        };
    }

    function loadStore() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && Array.isArray(parsed.doctors) && Array.isArray(parsed.patients) && Array.isArray(parsed.appointments)) {
                    return parsed;
                }
            }
        } catch (err) {
            console.warn("Could not read localStorage, using seed data:", err);
        }
        const seed = createInitialSeedData();
        saveStore(seed);
        return seed;
    }

    function saveStore(data) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
        } catch (err) {
            console.warn("Unable to persist to localStorage:", err);
        }
    }

    // Application State
    let db = loadStore();
    let activeView = "dashboard";
    let skeletonTimer = null;

    let selectedDashQueueId = null;
    let selectedDashDoctorId = null;
    let selectedPatientId = null;
    let selectedAppointmentId = null;
    let selectedDoctorId = null;

    // ========================================================================
    // TOAST & CONFIRMATION MODAL
    // ========================================================================

    function showToast(message, type = "info") {
        const stack = $("toastStack");
        const toast = document.createElement("div");
        toast.className = `toast toast-${type}`;
        toast.textContent = message;
        stack.appendChild(toast);
        setTimeout(() => {
            toast.style.opacity = "0";
            toast.style.transform = "translateY(8px)";
            toast.style.transition = "opacity 0.2s ease, transform 0.2s ease";
            setTimeout(() => toast.remove(), 220);
        }, 3200);
    }

    let pendingConfirmAction = null;

    function showConfirm(title, message, onConfirm) {
        $("confirmTitle").textContent = title;
        $("confirmMessage").textContent = message;
        pendingConfirmAction = onConfirm;
        $("confirmModal").classList.remove("hidden");
    }

    function closeConfirm() {
        $("confirmModal").classList.add("hidden");
        pendingConfirmAction = null;
    }

    // ========================================================================
    // 60 FPS ANIMATED LOADING SCREEN (MIRRORS SplashScreenWindow.java)
    // ========================================================================

    function runSplashAnimation(onComplete) {
        const overlay = $("splashOverlay");
        const canvas = $("splashCanvas");
        const ctx = canvas.getContext("2d");

        // HiDPI scaling
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const W = 540;
        const H = 330;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.scale(dpr, dpr);

        let progress = 0;
        let targetProgress = 0.28;
        let phase = 0;
        let statusText = "Initializing modern interface...";
        let ready = false;
        let animId = null;

        setTimeout(() => {
            statusText = "Connecting to DoctorTrack Web Datastore...";
            targetProgress = 0.62;
        }, 360);

        setTimeout(() => {
            statusText = "Loading doctors & patient schedules...";
            targetProgress = 0.90;
        }, 780);

        setTimeout(() => {
            ready = true;
            statusText = "Ready — launching workspace...";
            targetProgress = 1.0;
        }, 1180);

        function drawRoundRect(x, y, w, h, r) {
            ctx.beginPath();
            ctx.roundRect(x, y, w, h, r);
        }

        function frame() {
            phase += 0.085;
            progress += (targetProgress - progress) * 0.095;

            ctx.clearRect(0, 0, W, H);

            // 1. Slate Gradient Card Background
            const bgGrad = ctx.createLinearGradient(0, 0, W, H);
            bgGrad.addColorStop(0, "#0F172A");
            bgGrad.addColorStop(1, "#172540");
            drawRoundRect(0, 0, W, H, 28);
            ctx.fillStyle = bgGrad;
            ctx.fill();

            // Ambient Teal Glow
            const cx = W / 2;
            const cy = 104;
            const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 115);
            glow.addColorStop(0, "rgba(20, 184, 166, 0.20)");
            glow.addColorStop(1, "rgba(15, 23, 42, 0)");
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(cx, cy, 115, 0, Math.PI * 2);
            ctx.fill();

            // 2. Expanding Pulse Ripple Ring
            const pulseCycle = (phase * 0.45) % 1;
            const pulseRadius = 34 + pulseCycle * 30;
            const pulseAlpha = Math.max(0, (1 - pulseCycle) * 0.45);
            ctx.strokeStyle = `rgba(45, 212, 191, ${pulseAlpha.toFixed(3)})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.arc(cx, cy, pulseRadius, 0, Math.PI * 2);
            ctx.stroke();

            // 3. Minimalist Orbiting Arc Spinner
            const angleRad = phase * 0.68;
            ctx.lineCap = "round";
            ctx.lineWidth = 2.2;

            ctx.strokeStyle = "rgba(20, 184, 166, 0.80)";
            ctx.beginPath();
            ctx.arc(cx, cy, 38, angleRad, angleRad + 1.85);
            ctx.stroke();

            ctx.strokeStyle = "rgba(148, 163, 184, 0.28)";
            ctx.beginPath();
            ctx.arc(cx, cy, 38, angleRad + 2.6, angleRad + 5.2);
            ctx.stroke();

            // 4. Inner Emblem Circle & Medical Cross Silhouette
            ctx.fillStyle = "rgba(19, 78, 74, 0.85)";
            ctx.beginPath();
            ctx.arc(cx, cy, 29, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = "rgba(45, 212, 191, 0.24)";
            drawRoundRect(cx - 4, cy - 14, 8, 28, 4);
            ctx.fill();
            drawRoundRect(cx - 14, cy - 4, 28, 8, 4);
            ctx.fill();

            // 5. Animated Minimal ECG Heartbeat Wave
            ctx.beginPath();
            for (let x = cx - 26; x <= cx + 26; x++) {
                const norm = (x - cx) / 26;
                const envelope = Math.exp(-norm * norm * 3.5);
                const wave = Math.sin(norm * 8.0 - phase * 2.2) * 11.0 * envelope;
                if (x === cx - 26) ctx.moveTo(x, cy + wave);
                else ctx.lineTo(x, cy + wave);
            }
            ctx.strokeStyle = "#5EEAD4";
            ctx.lineWidth = 2.2;
            ctx.stroke();

            // 6. Brand Title & Subtitle
            ctx.textAlign = "center";
            ctx.fillStyle = "#F8FAFC";
            ctx.font = "700 25px Inter, 'Segoe UI', sans-serif";
            ctx.fillText("DoctorTrack", cx, 190);

            ctx.fillStyle = "#2DD4BF";
            ctx.font = "700 11px Inter, 'Segoe UI', sans-serif";
            ctx.fillText("DOCTOR  &  PATIENT  SCHEDULING  ·  WEB EDITION", cx, 212);

            // 7. Progress Bar & Status Footer
            const barX = 56;
            const barY = 274;
            const barW = W - 112;
            const barH = 5;

            ctx.textAlign = "left";
            ctx.fillStyle = "#94A3B8";
            ctx.font = "400 12px Inter, 'Segoe UI', sans-serif";
            ctx.fillText(statusText, barX, barY - 12);

            ctx.textAlign = "right";
            ctx.fillStyle = "#5EEAD4";
            ctx.font = "700 12px Inter, 'Segoe UI', sans-serif";
            ctx.fillText(`${Math.min(100, Math.round(progress * 100))}%`, barX + barW, barY - 12);

            // Track
            ctx.fillStyle = "#1E293B";
            drawRoundRect(barX, barY, barW, barH, barH);
            ctx.fill();

            // Fill
            const fillW = Math.max(barH, barW * progress);
            const barGrad = ctx.createLinearGradient(barX, barY, barX + fillW, barY);
            barGrad.addColorStop(0, "#0D9488");
            barGrad.addColorStop(1, "#5EEAD4");
            ctx.fillStyle = barGrad;
            drawRoundRect(barX, barY, fillW, barH, barH);
            ctx.fill();

            if (ready && progress > 0.985) {
                cancelAnimationFrame(animId);
                overlay.classList.add("fade-out");
                setTimeout(() => {
                    overlay.classList.add("hidden");
                    onComplete();
                }, 340);
                return;
            }

            animId = requestAnimationFrame(frame);
        }

        animId = requestAnimationFrame(frame);
    }

    // ========================================================================
    // NAVIGATION & SKELETON LOADER TRANSITIONS
    // ========================================================================

    function hideAllViewPanels() {
        $("skeletonDashboard").classList.add("hidden");
        $("skeletonSplit").classList.add("hidden");
        $("viewDashboard").classList.add("hidden");
        $("viewPatients").classList.add("hidden");
        $("viewAppointments").classList.add("hidden");
        $("viewDoctors").classList.add("hidden");
    }

    function showViewWithSkeleton(viewName) {
        activeView = viewName;
        if (skeletonTimer) clearTimeout(skeletonTimer);

        hideAllViewPanels();
        const skelId = viewName === "dashboard" ? "skeletonDashboard" : "skeletonSplit";
        $(skelId).classList.remove("hidden");

        // Refresh tables/KPIs behind the scenes while shimmer sweeps
        renderAllViews();

        skeletonTimer = setTimeout(() => {
            $(skelId).classList.add("hidden");
            if (viewName === "dashboard") $("viewDashboard").classList.remove("hidden");
            else if (viewName === "patients") $("viewPatients").classList.remove("hidden");
            else if (viewName === "appointments") $("viewAppointments").classList.remove("hidden");
            else if (viewName === "doctors") $("viewDoctors").classList.remove("hidden");
        }, 420);
    }

    function activateNav(viewName) {
        const buttons = document.querySelectorAll("#navList .nav-btn");
        buttons.forEach((btn) => {
            const match = btn.dataset.view === viewName;
            btn.classList.toggle("active", match);
            if (match) {
                $("topViewTitle").textContent = btn.dataset.title;
                $("topViewSubtitle").textContent = btn.dataset.subtitle;
            }
        });
        closeMobileSidebar();
        showViewWithSkeleton(viewName);
    }

    // ========================================================================
    // LIVE CLOCK & MOBILE SIDEBAR
    // ========================================================================

    function startLiveClock() {
        function update() {
            const now = new Date();
            $("clockTime").textContent = now.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit",
                hour12: true
            });
            $("clockDate").textContent = now.toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "2-digit",
                year: "numeric"
            });
        }
        update();
        setInterval(update, 1000);
    }

    function closeMobileSidebar() {
        $("sidebar").classList.remove("open");
        $("sidebarBackdrop").classList.add("hidden");
    }

    // ========================================================================
    // RENDERING: ALL VIEWS
    // ========================================================================

    function renderAllViews() {
        renderDashboard();
        renderPatientsTable();
        populateAppointmentSelectors();
        renderAppointmentsTable();
        renderDoctorsTable();
    }

    // 1. DASHBOARD
    function renderDashboard() {
        const today = getTodayISO();
        $("dashQueueHeading").textContent = `Today's Appointment Queue (${today})`;

        const totalDocs = db.doctors.length;
        const availDocs = db.doctors.filter((d) => d.status === "Available").length;
        $("kpiDoctorsValue").textContent = totalDocs;
        $("kpiDoctorsSub").textContent = `${availDocs} Available right now`;

        $("kpiPatientsValue").textContent = db.patients.length;

        const todayAppts = db.appointments
            .filter((a) => a.appointmentDate === today)
            .sort((a, b) => TIME_SLOTS.indexOf(a.appointmentTime) - TIME_SLOTS.indexOf(b.appointmentTime));

        const completedToday = todayAppts.filter((a) => a.status === "Completed").length;
        const activeToday = todayAppts.filter((a) => a.status === "Scheduled" || a.status === "In Consultation").length;

        $("kpiTodayApptValue").textContent = todayAppts.length;
        $("kpiTodayApptSub").textContent = `Scheduled for ${today}`;
        $("kpiCompletedValue").textContent = completedToday;
        $("kpiCompletedSub").textContent = `${activeToday} Active / Waiting today`;

        // Queue table
        const qBody = $("dashQueueBody");
        if (todayAppts.length === 0) {
            qBody.innerHTML = `<tr class="empty-row"><td colspan="7">No appointments scheduled for today (${today}). Click "+ New Appointment" to book a slot.</td></tr>`;
        } else {
            qBody.innerHTML = todayAppts.map((a) => {
                const doc = db.doctors.find((d) => d.id === a.doctorId);
                const pat = db.patients.find((p) => p.id === a.patientId);
                const sel = a.id === selectedDashQueueId ? "selected" : "";
                return `
                    <tr data-id="${a.id}" class="${sel}">
                        <td>#${a.id}</td>
                        <td><strong>${escapeHtml(a.appointmentTime)}</strong></td>
                        <td>${escapeHtml(pat ? pat.fullName : "Unknown")}</td>
                        <td>${escapeHtml(doc ? doc.fullName : "Unknown")}</td>
                        <td>${escapeHtml(doc ? doc.specialization : "-")}</td>
                        <td>${escapeHtml(a.reason)}</td>
                        <td>${statusBadgeHtml(a.status)}</td>
                    </tr>
                `;
            }).join("");
        }

        // Live Doctor Status Table
        const dBody = $("dashDoctorBody");
        const sortedDocs = [...db.doctors].sort((a, b) => a.fullName.localeCompare(b.fullName));
        if (sortedDocs.length === 0) {
            dBody.innerHTML = `<tr class="empty-row"><td colspan="3">No doctors registered yet.</td></tr>`;
        } else {
            dBody.innerHTML = sortedDocs.map((d) => {
                const sel = d.id === selectedDashDoctorId ? "selected" : "";
                return `
                    <tr data-id="${d.id}" class="${sel}">
                        <td><strong>${escapeHtml(d.fullName)}</strong></td>
                        <td>${escapeHtml(d.specialization)}</td>
                        <td>${statusBadgeHtml(d.status)}</td>
                    </tr>
                `;
            }).join("");
        }
    }

    function updateSelectedDashAppointmentStatus(newStatus) {
        if (!selectedDashQueueId) {
            showToast("Select an appointment from Today's Appointment Queue first.", "warning");
            return;
        }
        const appt = db.appointments.find((a) => a.id === selectedDashQueueId);
        if (!appt) return;
        appt.status = newStatus;
        saveStore(db);
        renderAllViews();
        showToast(`Appointment #${appt.id} marked as ${newStatus}.`, "success");
    }

    function cycleSelectedDashDoctorStatus() {
        if (!selectedDashDoctorId) {
            showToast("Select a doctor in Doctor Live Availability to cycle their status.", "warning");
            return;
        }
        const doc = db.doctors.find((d) => d.id === selectedDashDoctorId);
        if (!doc) return;
        doc.status = doc.status === "Available"
            ? "In Consultation"
            : doc.status === "In Consultation"
                ? "On Leave"
                : "Available";
        saveStore(db);
        renderAllViews();
        showToast(`${doc.fullName} is now ${doc.status}.`, "info");
    }

    // 2. PATIENT REGISTRY
    function renderPatientsTable() {
        const bloodFilter = $("filterPatBlood").value;
        const q = $("searchPat").value.trim().toLowerCase();

        const filtered = db.patients.filter((p) => {
            if (bloodFilter !== "All" && p.bloodType !== bloodFilter) return false;
            if (q) {
                const hay = `${p.fullName} ${p.phone} ${p.medicalNotes}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const body = $("patientTableBody");
        if (filtered.length === 0) {
            body.innerHTML = `<tr class="empty-row"><td colspan="7">No matching patient records found.</td></tr>`;
            return;
        }

        body.innerHTML = filtered.map((p) => {
            const sel = p.id === selectedPatientId ? "selected" : "";
            return `
                <tr data-id="${p.id}" class="${sel}">
                    <td>#${p.id}</td>
                    <td><strong>${escapeHtml(p.fullName)}</strong></td>
                    <td>${p.age}</td>
                    <td>${escapeHtml(p.gender)}</td>
                    <td><span class="status-badge badge-neutral">${escapeHtml(p.bloodType)}</span></td>
                    <td>${escapeHtml(p.phone)}</td>
                    <td>${escapeHtml(p.medicalNotes || "—")}</td>
                </tr>
            `;
        }).join("");
    }

    function clearPatientForm() {
        selectedPatientId = null;
        $("patName").value = "";
        $("patAge").value = "";
        $("patGender").value = "Male";
        $("patBlood").value = "O+";
        $("patPhone").value = "";
        $("patNotes").value = "";
        renderPatientsTable();
    }

    function addPatient() {
        const fullName = $("patName").value.trim();
        const ageVal = $("patAge").value.trim();
        const phone = $("patPhone").value.trim();

        if (!fullName || !ageVal || !phone) {
            showToast("Please fill in Patient Full Name, Age, and Contact Number.", "warning");
            return;
        }

        db.patients.push({
            id: db.nextIds.patient++,
            fullName,
            age: Math.max(0, parseInt(ageVal, 10) || 0),
            gender: $("patGender").value,
            bloodType: $("patBlood").value,
            phone,
            medicalNotes: $("patNotes").value.trim()
        });
        saveStore(db);
        clearPatientForm();
        renderAllViews();
        showToast(`Patient "${fullName}" registered successfully.`, "success");
    }

    function updatePatient() {
        if (!selectedPatientId) {
            showToast("Select a patient row from the table to update.", "warning");
            return;
        }
        const fullName = $("patName").value.trim();
        const ageVal = $("patAge").value.trim();
        const phone = $("patPhone").value.trim();

        if (!fullName || !ageVal || !phone) {
            showToast("Please complete Patient Name, Age, and Contact Number.", "warning");
            return;
        }

        const pat = db.patients.find((p) => p.id === selectedPatientId);
        if (!pat) return;
        pat.fullName = fullName;
        pat.age = Math.max(0, parseInt(ageVal, 10) || 0);
        pat.gender = $("patGender").value;
        pat.bloodType = $("patBlood").value;
        pat.phone = phone;
        pat.medicalNotes = $("patNotes").value.trim();

        saveStore(db);
        clearPatientForm();
        renderAllViews();
        showToast(`Updated patient profile for "${fullName}".`, "success");
    }

    function deletePatient() {
        if (!selectedPatientId) {
            showToast("Select a patient row from the table to delete.", "warning");
            return;
        }
        const pat = db.patients.find((p) => p.id === selectedPatientId);
        showConfirm(
            "Delete Patient Record",
            `Delete "${pat ? pat.fullName : "this patient"}" and all of their linked appointments?`,
            () => {
                db.patients = db.patients.filter((p) => p.id !== selectedPatientId);
                db.appointments = db.appointments.filter((a) => a.patientId !== selectedPatientId);
                saveStore(db);
                clearPatientForm();
                renderAllViews();
                showToast("Patient record and linked appointments deleted.", "danger");
            }
        );
    }

    // 3. APPOINTMENT SCHEDULER
    function populateAppointmentSelectors() {
        const docSelect = $("apptDoctor");
        const patSelect = $("apptPatient");
        const prevDoc = docSelect.value;
        const prevPat = patSelect.value;

        const sortedDocs = [...db.doctors].sort((a, b) => a.fullName.localeCompare(b.fullName));
        docSelect.innerHTML = sortedDocs.length
            ? sortedDocs.map((d) => `<option value="${d.id}">${escapeHtml(d.fullName)} (${escapeHtml(d.specialization)} · ${escapeHtml(d.status)})</option>`).join("")
            : `<option value="">No doctors available</option>`;

        const sortedPats = [...db.patients].sort((a, b) => a.fullName.localeCompare(b.fullName));
        patSelect.innerHTML = sortedPats.length
            ? sortedPats.map((p) => `<option value="${p.id}">${escapeHtml(p.fullName)} (${p.age}y/${escapeHtml(p.gender)} · ${escapeHtml(p.bloodType)})</option>`).join("")
            : `<option value="">No patients registered</option>`;

        if (prevDoc && sortedDocs.some((d) => String(d.id) === prevDoc)) docSelect.value = prevDoc;
        if (prevPat && sortedPats.some((p) => String(p.id) === prevPat)) patSelect.value = prevPat;
    }

    function hasConflict(doctorId, date, time, excludeId = null) {
        return db.appointments.some((a) =>
            a.doctorId === doctorId &&
            a.appointmentDate === date &&
            a.appointmentTime === time &&
            (a.status === "Scheduled" || a.status === "In Consultation") &&
            a.id !== excludeId
        );
    }

    function renderAppointmentsTable() {
        const dateScope = $("filterApptDateScope").value;
        const selectedDate = $("filterApptDate").value;
        const statusFilter = $("filterApptStatus").value;
        const q = $("searchAppt").value.trim().toLowerCase();
        const today = getTodayISO();

        const filtered = db.appointments
            .filter((a) => {
                if (dateScope === "Today" && a.appointmentDate !== today) return false;
                if (dateScope === "Selected" && selectedDate && a.appointmentDate !== selectedDate) return false;
                if (statusFilter !== "All" && a.status !== statusFilter) return false;
                if (q) {
                    const doc = db.doctors.find((d) => d.id === a.doctorId);
                    const pat = db.patients.find((p) => p.id === a.patientId);
                    const hay = `${doc ? doc.fullName : ""} ${pat ? pat.fullName : ""} ${a.reason}`.toLowerCase();
                    if (!hay.includes(q)) return false;
                }
                return true;
            })
            .sort((a, b) => {
                if (a.appointmentDate !== b.appointmentDate) return b.appointmentDate.localeCompare(a.appointmentDate);
                return TIME_SLOTS.indexOf(a.appointmentTime) - TIME_SLOTS.indexOf(b.appointmentTime);
            });

        const body = $("appointmentTableBody");
        if (filtered.length === 0) {
            body.innerHTML = `<tr class="empty-row"><td colspan="8">No appointments match your active filters.</td></tr>`;
            return;
        }

        body.innerHTML = filtered.map((a) => {
            const doc = db.doctors.find((d) => d.id === a.doctorId);
            const pat = db.patients.find((p) => p.id === a.patientId);
            const sel = a.id === selectedAppointmentId ? "selected" : "";
            return `
                <tr data-id="${a.id}" class="${sel}">
                    <td>#${a.id}</td>
                    <td>${escapeHtml(a.appointmentDate)}</td>
                    <td><strong>${escapeHtml(a.appointmentTime)}</strong></td>
                    <td>${escapeHtml(doc ? doc.fullName : "Unknown")}</td>
                    <td>${escapeHtml(doc ? doc.specialization : "-")}</td>
                    <td>${escapeHtml(pat ? pat.fullName : "Unknown")}</td>
                    <td>${escapeHtml(a.reason)}</td>
                    <td>${statusBadgeHtml(a.status)}</td>
                </tr>
            `;
        }).join("");
    }

    function clearAppointmentForm() {
        selectedAppointmentId = null;
        $("apptDate").value = getTodayISO();
        $("apptTime").value = "09:00 AM";
        $("apptReason").value = "";
        $("apptStatus").value = "Scheduled";
        renderAppointmentsTable();
    }

    function addAppointment() {
        const doctorId = parseInt($("apptDoctor").value, 10);
        const patientId = parseInt($("apptPatient").value, 10);
        const appointmentDate = $("apptDate").value;
        const appointmentTime = $("apptTime").value;
        const reason = $("apptReason").value.trim();
        const status = $("apptStatus").value;

        const doctor = db.doctors.find((d) => d.id === doctorId);
        const patient = db.patients.find((p) => p.id === patientId);

        if (!doctor || !patient) {
            showToast("Please select both a Doctor and a Patient.", "warning");
            return;
        }
        if (!appointmentDate) {
            showToast("Please select an appointment date.", "warning");
            return;
        }
        if (!reason) {
            showToast("Please enter the reason for visit or chief complaint.", "warning");
            $("apptReason").focus();
            return;
        }
        if (doctor.status === "On Leave" && status !== "Cancelled") {
            showToast(`${doctor.fullName} is currently marked "On Leave". Please choose an available doctor.`, "warning");
            return;
        }
        if (status !== "Cancelled" && hasConflict(doctorId, appointmentDate, appointmentTime, null)) {
            showToast(`Conflict! ${doctor.fullName} already has an active slot on ${appointmentDate} at ${appointmentTime}.`, "danger");
            return;
        }

        db.appointments.push({
            id: db.nextIds.appointment++,
            doctorId,
            patientId,
            appointmentDate,
            appointmentTime,
            reason,
            status
        });
        saveStore(db);
        clearAppointmentForm();
        renderAllViews();
        showToast("Appointment booked successfully!", "success");
    }

    function updateAppointment() {
        if (!selectedAppointmentId) {
            showToast("Select an appointment row from the table to update.", "warning");
            return;
        }
        const doctorId = parseInt($("apptDoctor").value, 10);
        const patientId = parseInt($("apptPatient").value, 10);
        const appointmentDate = $("apptDate").value;
        const appointmentTime = $("apptTime").value;
        const reason = $("apptReason").value.trim();
        const status = $("apptStatus").value;
        const doctor = db.doctors.find((d) => d.id === doctorId);

        if (!doctor || !patientId || !appointmentDate || !reason) {
            showToast("Please fill in all appointment fields before updating.", "warning");
            return;
        }
        if (status !== "Cancelled" && hasConflict(doctorId, appointmentDate, appointmentTime, selectedAppointmentId)) {
            showToast(`Conflict! ${doctor.fullName} already has another active slot on ${appointmentDate} at ${appointmentTime}.`, "danger");
            return;
        }

        const appt = db.appointments.find((a) => a.id === selectedAppointmentId);
        if (!appt) return;
        appt.doctorId = doctorId;
        appt.patientId = patientId;
        appt.appointmentDate = appointmentDate;
        appt.appointmentTime = appointmentTime;
        appt.reason = reason;
        appt.status = status;

        saveStore(db);
        clearAppointmentForm();
        renderAllViews();
        showToast(`Appointment #${appt.id} updated.`, "success");
    }

    function deleteAppointment() {
        if (!selectedAppointmentId) {
            showToast("Select an appointment row from the table to delete.", "warning");
            return;
        }
        showConfirm(
            "Delete Appointment",
            `Are you sure you want to delete Appointment #${selectedAppointmentId}?`,
            () => {
                db.appointments = db.appointments.filter((a) => a.id !== selectedAppointmentId);
                saveStore(db);
                clearAppointmentForm();
                renderAllViews();
                showToast("Appointment deleted.", "danger");
            }
        );
    }

    // 4. DOCTOR TRACKER
    function renderDoctorsTable() {
        const specFilter = $("filterDocSpec").value;
        const statusFilter = $("filterDocStatus").value;
        const q = $("searchDoc").value.trim().toLowerCase();

        const filtered = db.doctors.filter((d) => {
            if (specFilter !== "All" && d.specialization !== specFilter) return false;
            if (statusFilter !== "All" && d.status !== statusFilter) return false;
            if (q) {
                const hay = `${d.fullName} ${d.roomNumber} ${d.phone} ${d.specialization}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        const body = $("doctorTableBody");
        if (filtered.length === 0) {
            body.innerHTML = `<tr class="empty-row"><td colspan="8">No matching doctors found.</td></tr>`;
            return;
        }

        body.innerHTML = filtered.map((d) => {
            const sel = d.id === selectedDoctorId ? "selected" : "";
            return `
                <tr data-id="${d.id}" class="${sel}">
                    <td>#${d.id}</td>
                    <td><strong>${escapeHtml(d.fullName)}</strong></td>
                    <td>${escapeHtml(d.specialization)}</td>
                    <td>${escapeHtml(d.roomNumber)}</td>
                    <td>${escapeHtml(d.phone)}</td>
                    <td>${escapeHtml(d.shiftHours)}</td>
                    <td class="text-right"><strong>${formatCurrency(d.consultationFee)}</strong></td>
                    <td>${statusBadgeHtml(d.status)}</td>
                </tr>
            `;
        }).join("");
    }

    function clearDoctorForm() {
        selectedDoctorId = null;
        $("docName").value = "";
        $("docSpec").selectedIndex = 0;
        $("docRoom").value = "";
        $("docPhone").value = "";
        $("docShift").selectedIndex = 0;
        $("docFee").value = "500.00";
        $("docStatus").value = "Available";
        renderDoctorsTable();
    }

    function addDoctor() {
        let fullName = $("docName").value.trim();
        const roomNumber = $("docRoom").value.trim();
        const phone = $("docPhone").value.trim();
        const feeVal = $("docFee").value.trim();

        if (!fullName || !roomNumber || !phone || !feeVal) {
            showToast("Please fill in Doctor Name, Room Number, Contact Number, and Consultation Fee.", "warning");
            return;
        }
        if (!fullName.startsWith("Dr.")) {
            fullName = "Dr. " + fullName;
        }

        db.doctors.push({
            id: db.nextIds.doctor++,
            fullName,
            specialization: $("docSpec").value,
            roomNumber,
            phone,
            shiftHours: $("docShift").value,
            consultationFee: Math.max(0, parseFloat(feeVal) || 0),
            status: $("docStatus").value
        });
        saveStore(db);
        clearDoctorForm();
        renderAllViews();
        showToast(`${fullName} added to Doctor Tracker.`, "success");
    }

    function updateDoctor() {
        if (!selectedDoctorId) {
            showToast("Select a doctor row from the table to update.", "warning");
            return;
        }
        const fullName = $("docName").value.trim();
        const roomNumber = $("docRoom").value.trim();
        const phone = $("docPhone").value.trim();
        const feeVal = $("docFee").value.trim();

        if (!fullName || !roomNumber || !phone || !feeVal) {
            showToast("Please complete all doctor fields before updating.", "warning");
            return;
        }

        const doc = db.doctors.find((d) => d.id === selectedDoctorId);
        if (!doc) return;
        doc.fullName = fullName;
        doc.specialization = $("docSpec").value;
        doc.roomNumber = roomNumber;
        doc.phone = phone;
        doc.shiftHours = $("docShift").value;
        doc.consultationFee = Math.max(0, parseFloat(feeVal) || 0);
        doc.status = $("docStatus").value;

        saveStore(db);
        clearDoctorForm();
        renderAllViews();
        showToast(`Updated profile for ${fullName}.`, "success");
    }

    function deleteDoctor() {
        if (!selectedDoctorId) {
            showToast("Select a doctor row from the table to delete.", "warning");
            return;
        }
        const doc = db.doctors.find((d) => d.id === selectedDoctorId);
        showConfirm(
            "Remove Doctor",
            `Remove ${doc ? doc.fullName : "this doctor"} and their linked appointments?`,
            () => {
                db.doctors = db.doctors.filter((d) => d.id !== selectedDoctorId);
                db.appointments = db.appointments.filter((a) => a.doctorId !== selectedDoctorId);
                saveStore(db);
                clearDoctorForm();
                renderAllViews();
                showToast("Doctor and linked appointments removed.", "danger");
            }
        );
    }

    // ========================================================================
    // EXPORT SQL & RESET DEMO DATA
    // ========================================================================

    function sqlQuote(str) {
        return `'${String(str ?? "").replace(/'/g, "''")}'`;
    }

    function exportToSql() {
        const lines = [
            "-- DoctorTrack Web Edition Export (Compatible with MySQL doctor_track_db)",
            "CREATE DATABASE IF NOT EXISTS doctor_track_db;",
            "USE doctor_track_db;",
            "",
            "DELETE FROM appointments;",
            "DELETE FROM doctors;",
            "DELETE FROM patients;",
            ""
        ];

        db.doctors.forEach((d) => {
            lines.push(
                `INSERT INTO doctors (id, full_name, specialization, room_number, phone, shift_hours, consultation_fee, status) VALUES (${d.id}, ${sqlQuote(d.fullName)}, ${sqlQuote(d.specialization)}, ${sqlQuote(d.roomNumber)}, ${sqlQuote(d.phone)}, ${sqlQuote(d.shiftHours)}, ${Number(d.consultationFee).toFixed(2)}, ${sqlQuote(d.status)});`
            );
        });
        lines.push("");

        db.patients.forEach((p) => {
            lines.push(
                `INSERT INTO patients (id, full_name, age, gender, blood_type, phone, medical_notes) VALUES (${p.id}, ${sqlQuote(p.fullName)}, ${p.age}, ${sqlQuote(p.gender)}, ${sqlQuote(p.bloodType)}, ${sqlQuote(p.phone)}, ${sqlQuote(p.medicalNotes)});`
            );
        });
        lines.push("");

        db.appointments.forEach((a) => {
            lines.push(
                `INSERT INTO appointments (id, doctor_id, patient_id, appointment_date, appointment_time, reason, status) VALUES (${a.id}, ${a.doctorId}, ${a.patientId}, ${sqlQuote(a.appointmentDate)}, ${sqlQuote(a.appointmentTime)}, ${sqlQuote(a.reason)}, ${sqlQuote(a.status)});`
            );
        });

        const blob = new Blob([lines.join("\n")], { type: "application/sql" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `doctor_track_export_${getTodayISO()}.sql`;
        link.click();
        URL.revokeObjectURL(url);
        showToast("Exported current clinic records to .sql file.", "success");
    }

    function resetDemoData() {
        showConfirm(
            "Reset Demo Data",
            "Restore the default sample doctors, patients, and today's appointments? Your unsaved browser changes will be replaced.",
            () => {
                db = createInitialSeedData();
                saveStore(db);
                selectedDashQueueId = null;
                selectedDashDoctorId = null;
                clearPatientForm();
                clearAppointmentForm();
                clearDoctorForm();
                showViewWithSkeleton(activeView);
                showToast("Sample clinic data restored.", "info");
            }
        );
    }

    // ========================================================================
    // INITIALIZATION & EVENT WIRING
    // ========================================================================

    function populateStaticDropdowns() {
        $("apptTime").innerHTML = TIME_SLOTS.map((t) => `<option value="${t}">${t}</option>`).join("");
        $("apptTime").value = "09:00 AM";
        $("apptDate").value = getTodayISO();
        $("filterApptDate").value = getTodayISO();

        $("docSpec").innerHTML = SPECIALIZATIONS.map((s) => `<option value="${s}">${s}</option>`).join("");
        $("filterDocSpec").innerHTML = `<option value="All">All Specialties</option>` +
            SPECIALIZATIONS.map((s) => `<option value="${s}">${s}</option>`).join("");

        $("docShift").innerHTML = SHIFTS.map((s) => `<option value="${s}">${s}</option>`).join("");
    }

    function wireEvents() {
        // Sidebar navigation
        document.querySelectorAll("#navList .nav-btn").forEach((btn) => {
            btn.addEventListener("click", () => activateNav(btn.dataset.view));
        });

        // Mobile sidebar drawer
        $("btnMenuToggle").addEventListener("click", () => {
            $("sidebar").classList.toggle("open");
            $("sidebarBackdrop").classList.toggle("hidden");
        });
        $("sidebarBackdrop").addEventListener("click", closeMobileSidebar);

        // Header quick actions
        $("btnRefreshData").addEventListener("click", () => showViewWithSkeleton(activeView));
        $("btnQuickBook").addEventListener("click", () => activateNav("appointments"));

        // Sidebar utilities
        $("btnExportSql").addEventListener("click", exportToSql);
        $("btnResetDemo").addEventListener("click", resetDemoData);

        // Confirm modal
        $("btnConfirmCancel").addEventListener("click", closeConfirm);
        $("btnConfirmOk").addEventListener("click", () => {
            const action = pendingConfirmAction;
            closeConfirm();
            if (typeof action === "function") action();
        });

        // Dashboard table row selections & quick actions
        $("dashQueueBody").addEventListener("click", (e) => {
            const tr = e.target.closest("tr[data-id]");
            if (!tr) return;
            selectedDashQueueId = parseInt(tr.dataset.id, 10);
            renderDashboard();
        });
        $("dashDoctorBody").addEventListener("click", (e) => {
            const tr = e.target.closest("tr[data-id]");
            if (!tr) return;
            selectedDashDoctorId = parseInt(tr.dataset.id, 10);
            renderDashboard();
        });
        $("btnDashStartConsult").addEventListener("click", () => updateSelectedDashAppointmentStatus("In Consultation"));
        $("btnDashComplete").addEventListener("click", () => updateSelectedDashAppointmentStatus("Completed"));
        $("btnDashCancel").addEventListener("click", () => updateSelectedDashAppointmentStatus("Cancelled"));
        $("btnDashCycleDoc").addEventListener("click", cycleSelectedDashDoctorStatus);

        // Patients CRUD & filters
        $("btnAddPatient").addEventListener("click", addPatient);
        $("btnUpdatePatient").addEventListener("click", updatePatient);
        $("btnDeletePatient").addEventListener("click", deletePatient);
        $("btnClearPatient").addEventListener("click", clearPatientForm);
        $("filterPatBlood").addEventListener("change", renderPatientsTable);
        $("searchPat").addEventListener("input", renderPatientsTable);
        $("patientTableBody").addEventListener("click", (e) => {
            const tr = e.target.closest("tr[data-id]");
            if (!tr) return;
            const id = parseInt(tr.dataset.id, 10);
            const pat = db.patients.find((p) => p.id === id);
            if (!pat) return;
            selectedPatientId = id;
            $("patName").value = pat.fullName;
            $("patAge").value = pat.age;
            $("patGender").value = pat.gender;
            $("patBlood").value = pat.bloodType;
            $("patPhone").value = pat.phone;
            $("patNotes").value = pat.medicalNotes || "";
            renderPatientsTable();
        });

        // Appointments CRUD & filters
        $("btnAddAppt").addEventListener("click", addAppointment);
        $("btnUpdateAppt").addEventListener("click", updateAppointment);
        $("btnDeleteAppt").addEventListener("click", deleteAppointment);
        $("btnClearAppt").addEventListener("click", clearAppointmentForm);
        $("filterApptDateScope").addEventListener("change", () => {
            $("filterApptDate").disabled = $("filterApptDateScope").value !== "Selected";
            renderAppointmentsTable();
        });
        $("filterApptDate").addEventListener("change", renderAppointmentsTable);
        $("filterApptStatus").addEventListener("change", renderAppointmentsTable);
        $("searchAppt").addEventListener("input", renderAppointmentsTable);
        $("appointmentTableBody").addEventListener("click", (e) => {
            const tr = e.target.closest("tr[data-id]");
            if (!tr) return;
            const id = parseInt(tr.dataset.id, 10);
            const appt = db.appointments.find((a) => a.id === id);
            if (!appt) return;
            selectedAppointmentId = id;
            $("apptDoctor").value = String(appt.doctorId);
            $("apptPatient").value = String(appt.patientId);
            $("apptDate").value = appt.appointmentDate;
            $("apptTime").value = appt.appointmentTime;
            $("apptReason").value = appt.reason;
            $("apptStatus").value = appt.status;
            renderAppointmentsTable();
        });

        // Doctors CRUD & filters
        $("btnAddDoctor").addEventListener("click", addDoctor);
        $("btnUpdateDoctor").addEventListener("click", updateDoctor);
        $("btnDeleteDoctor").addEventListener("click", deleteDoctor);
        $("btnClearDoctor").addEventListener("click", clearDoctorForm);
        $("filterDocSpec").addEventListener("change", renderDoctorsTable);
        $("filterDocStatus").addEventListener("change", renderDoctorsTable);
        $("searchDoc").addEventListener("input", renderDoctorsTable);
        $("doctorTableBody").addEventListener("click", (e) => {
            const tr = e.target.closest("tr[data-id]");
            if (!tr) return;
            const id = parseInt(tr.dataset.id, 10);
            const doc = db.doctors.find((d) => d.id === id);
            if (!doc) return;
            selectedDoctorId = id;
            $("docName").value = doc.fullName;
            $("docSpec").value = doc.specialization;
            $("docRoom").value = doc.roomNumber;
            $("docPhone").value = doc.phone;
            $("docShift").value = doc.shiftHours;
            $("docFee").value = Number(doc.consultationFee).toFixed(2);
            $("docStatus").value = doc.status;
            renderDoctorsTable();
        });
    }

    document.addEventListener("DOMContentLoaded", () => {
        populateStaticDropdowns();
        wireEvents();
        startLiveClock();
        runSplashAnimation(() => {
            showViewWithSkeleton("dashboard");
        });
    });
})();
