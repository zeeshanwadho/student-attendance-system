
let students = JSON.parse(localStorage.getItem("students")) || [];
let attendance = JSON.parse(localStorage.getItem("attendance")) || [];

const today = new Date().toISOString().split("T")[0];

document.getElementById("today").textContent =
    new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });

document.getElementById("attendanceDate").value = today;
document.getElementById("reportDate").value = today;

function saveData() {
    localStorage.setItem("students", JSON.stringify(students));
    localStorage.setItem("attendance", JSON.stringify(attendance));
}

function showPage(pageId, button) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");
    button.classList.add("active");

    const titles = {
        dashboard: "Dashboard",
        students: "Students",
        attendance: "Attendance",
        reports: "Reports"
    };

    document.getElementById("pageTitle").textContent = titles[pageId];

    if (pageId === "dashboard") updateDashboard();
    if (pageId === "students") renderStudents();
    if (pageId === "attendance") renderAttendance();
    if (pageId === "reports") generateReport();
}

// ADD STUDENT
document.getElementById("studentForm").addEventListener("submit", function(e) {
    e.preventDefault();

    const roll = document.getElementById("roll").value.trim();
    const name = document.getElementById("name").value.trim();
    const section = document.getElementById("section").value.trim();

    if (students.some(s => s.roll.toLowerCase() === roll.toLowerCase())) {
        alert("This roll number already exists!");
        return;
    }

    students.push({
        id: Date.now(),
        roll,
        name,
        section
    });

    saveData();
    this.reset();
    renderStudents();
    updateDashboard();

    alert("Student added successfully!");
});

// SHOW STUDENTS
function renderStudents() {
    const table = document.getElementById("studentTable");
    const search = document.getElementById("studentSearch").value.toLowerCase();

    table.innerHTML = "";

    const filtered = students.filter(s =>
        s.name.toLowerCase().includes(search) ||
        s.roll.toLowerCase().includes(search) ||
        (s.section || "").toLowerCase().includes(search)
    );

    filtered.forEach(s => {
        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${escapeHTML(s.roll)}</td>
            <td>${escapeHTML(s.name)}</td>
            <td>${escapeHTML(s.section || "-")}</td>
            <td><button class="danger" onclick="deleteStudent(${s.id})">Delete</button></td>
        `;

        table.appendChild(tr);
    });
}

// DELETE STUDENT
function deleteStudent(id) {
    if (!confirm("Are you sure you want to delete this student?")) return;

    students = students.filter(s => s.id !== id);
    attendance = attendance.filter(a => a.student_id !== id);

    saveData();
    renderStudents();
    renderAttendance();
    generateReport();
    updateDashboard();
}

// ATTENDANCE PAGE
function renderAttendance() {
    const date = document.getElementById("attendanceDate").value || today;
    const table = document.getElementById("attendanceTable");

    table.innerHTML = "";

    students.forEach(student => {
        const record = attendance.find(a =>
            a.student_id === student.id && a.date === date
        );

        const status = record ? record.status : "Present";

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${escapeHTML(student.roll)}</td>
            <td>${escapeHTML(student.name)}</td>
            <td>${escapeHTML(student.section || "-")}</td>
            <td>
                <select id="status-${student.id}">
                    <option value="Present" ${status === "Present" ? "selected" : ""}>Present</option>
                    <option value="Absent" ${status === "Absent" ? "selected" : ""}>Absent</option>
                </select>
            </td>
        `;

        table.appendChild(tr);
    });
}

// SAVE ATTENDANCE
function saveAttendance() {
    const date = document.getElementById("attendanceDate").value;

    if (!date) {
        alert("Please select a date.");
        return;
    }

    students.forEach(student => {
        const select = document.getElementById(`status-${student.id}`);
        if (!select) return;

        const status = select.value;

        const existingIndex = attendance.findIndex(a =>
            a.student_id === student.id && a.date === date
        );

        const record = {
            student_id: student.id,
            date,
            status
        };

        if (existingIndex >= 0) {
            attendance[existingIndex] = record;
        } else {
            attendance.push(record);
        }
    });

    saveData();
    updateDashboard();
    generateReport();

    alert("Attendance saved successfully!");
}

// DASHBOARD
function updateDashboard() {
    const total = students.length;

    const todayRecords = attendance.filter(a => a.date === today);
    const present = todayRecords.filter(a => a.status === "Present").length;
    const absent = todayRecords.filter(a => a.status === "Absent").length;

    const rate = total > 0 ? Math.round((present / total) * 100) : 0;

    document.getElementById("totalStudents").textContent = total;
    document.getElementById("presentToday").textContent = present;
    document.getElementById("absentToday").textContent = absent;
    document.getElementById("attendanceRate").textContent = rate + "%";
    document.getElementById("progressBar").style.width = rate + "%";

    const message = document.getElementById("dashboardMessage");

    if (total === 0) {
        message.textContent = "Add students to get started.";
    } else if (todayRecords.length === 0) {
        message.textContent = "Today's attendance has not been saved yet.";
    } else {
        message.textContent = `${present} out of ${total} students present today.`;
    }
}

// REPORT
function generateReport() {
    const date = document.getElementById("reportDate").value || today;
    const table = document.getElementById("reportTable");
    const summary = document.getElementById("reportSummary");

    table.innerHTML = "";

    let present = 0;
    let absent = 0;
    let notMarked = 0;

    students.forEach(student => {
        const record = attendance.find(a =>
            a.student_id === student.id && a.date === date
        );

        const status = record ? record.status : "Not Marked";

        if (status === "Present") present++;
        else if (status === "Absent") absent++;
        else notMarked++;

        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td>${escapeHTML(student.roll)}</td>
            <td>${escapeHTML(student.name)}</td>
            <td>${escapeHTML(student.section || "-")}</td>
            <td class="${status === "Present" ? "status-present" : status === "Absent" ? "status-absent" : ""}">
                ${status}
            </td>
        `;

        table.appendChild(tr);
    });

    summary.textContent =
        `Date: ${date} | Total: ${students.length} | Present: ${present} | Absent: ${absent} | Not Marked: ${notMarked}`;
}

// DATE CHANGES
document.getElementById("attendanceDate").addEventListener("change", renderAttendance);
document.getElementById("reportDate").addEventListener("change", generateReport);

// HTML ESCAPE HELPER
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char]));
}

// INITIALIZE
renderStudents();
renderAttendance();
generateReport();
updateDashboard();
