
function getToday() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, function(char) {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };
        return entities[char];
    });
}


// NAVIGATION
function showPage(pageName) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.add("hidden");
    });

    document.getElementById(pageName).classList.remove("hidden");

    if (pageName === "dashboard") updateDashboard();
    if (pageName === "students") renderStudents();
    if (pageName === "attendance") renderAttendance();
    if (pageName === "reports") renderReports();
}


// LOAD STUDENTS
async function getStudents() {
    const response = await fetch("/api/students");
    if (!response.ok) throw new Error("Could not load students");
    return await response.json();
}


// ADD STUDENT
document.getElementById("studentForm").addEventListener("submit", async function(e) {
    e.preventDefault();

    const student = {
        name: document.getElementById("studentName").value.trim(),
        roll: document.getElementById("rollNumber").value.trim(),
        section: document.getElementById("section").value.trim()
    };

    try {
        const response = await fetch("/api/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(student)
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error || "Could not add student");
            return;
        }

        alert("Student added successfully!");

        this.reset();
        renderStudents();
        updateDashboard();

    } catch (error) {
        alert("Server error. Check Flask and MySQL.");
    }
});


// DISPLAY STUDENTS
async function renderStudents() {
    const table = document.getElementById("studentTable");

    try {
        const students = await getStudents();
        const search = document.getElementById("searchStudent").value.toLowerCase();

        const filtered = students.filter(student =>
            String(student.name).toLowerCase().includes(search) ||
            String(student.roll_number).toLowerCase().includes(search) ||
            String(student.section || "").toLowerCase().includes(search)
        );

        table.innerHTML = filtered.map(student => `
            <tr>
                <td>${escapeHTML(student.roll_number)}</td>
                <td>${escapeHTML(student.name)}</td>
                <td>${escapeHTML(student.section || "")}</td>
                <td>
                    <button class="delete-btn"
                        onclick="deleteStudent(${student.id})">
                        Delete
                    </button>
                </td>
            </tr>
        `).join("");

    } catch (error) {
        table.innerHTML = "<tr><td colspan='4'>Unable to load students</td></tr>";
    }
}


// DELETE STUDENT
async function deleteStudent(id) {
    if (!confirm("Are you sure you want to delete this student?")) return;

    try {
        const response = await fetch(`/api/students/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) throw new Error("Delete failed");

        renderStudents();
        updateDashboard();

    } catch (error) {
        alert("Unable to delete student.");
    }
}


// LOAD ATTENDANCE
async function renderAttendance() {
    const date = document.getElementById("attendanceDate").value;
    const table = document.getElementById("attendanceTable");

    try {
        const students = await getStudents();

        const response = await fetch(`/api/attendance?date=${encodeURIComponent(date)}`);
        if (!response.ok) throw new Error("Attendance loading failed");

        const savedRecords = await response.json();

        const savedMap = {};
        savedRecords.forEach(record => {
            savedMap[record.student_id] = record.status;
        });

        table.innerHTML = students.map(student => `
            <tr>
                <td>${escapeHTML(student.roll_number)}</td>
                <td>${escapeHTML(student.name)}</td>
                <td>${escapeHTML(student.section || "")}</td>
                <td>
                    <select class="status"
                        data-student-id="${student.id}">
                        <option value="Present"
                            ${savedMap[student.id] === "Present" ? "selected" : ""}>
                            Present
                        </option>
                        <option value="Absent"
                            ${savedMap[student.id] === "Absent" ? "selected" : ""}>
                            Absent
                        </option>
                    </select>
                </td>
            </tr>
        `).join("");

    } catch (error) {
        table.innerHTML = "<tr><td colspan='4'>Unable to load attendance</td></tr>";
    }
}


// SAVE ATTENDANCE
async function saveAttendance() {
    const date = document.getElementById("attendanceDate").value;

    const records = Array.from(document.querySelectorAll(".status")).map(select => ({
        student_id: Number(select.dataset.studentId),
        status: select.value
    }));

    try {
        const response = await fetch("/api/attendance", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                date: date,
                records: records
            })
        });

        const result = await response.json();

        if (!response.ok) throw new Error(result.error || "Save failed");

        alert("Attendance saved successfully!");
        updateDashboard();

    } catch (error) {
        alert("Could not save attendance. Check your server.");
    }
}


// DASHBOARD
async function updateDashboard() {
    try {
        const students = await getStudents();

        const response = await fetch(`/api/attendance?date=${encodeURIComponent(getToday())}`);
        if (!response.ok) throw new Error("Dashboard loading failed");

        const records = await response.json();

        const present = records.filter(r => r.status === "Present").length;
        const absent = records.filter(r => r.status === "Absent").length;
        const marked = present + absent;

        const rate = marked > 0
            ? Math.round((present / marked) * 100)
            : 0;

        document.getElementById("totalStudents").textContent = students.length;
        document.getElementById("presentToday").textContent = present;
        document.getElementById("absentToday").textContent = absent;
        document.getElementById("attendanceRate").textContent = rate + "%";

    } catch (error) {
        console.error("Dashboard error:", error);
    }
}


// REPORTS
async function renderReports() {
    const date = document.getElementById("reportDate").value;

    const table = document.getElementById("reportTable");
    const summary = document.getElementById("reportSummary");

    try {
        const students = await getStudents();

        const response = await fetch(`/api/attendance?date=${encodeURIComponent(date)}`);
        if (!response.ok) throw new Error("Report loading failed");

        const records = await response.json();

        const attendanceMap = {};
        records.forEach(record => {
            attendanceMap[record.student_id] = record.status;
        });

        const present = records.filter(r => r.status === "Present").length;
        const absent = records.filter(r => r.status === "Absent").length;

        summary.innerHTML = `
            <h3>Attendance Report — ${escapeHTML(date)}</h3>
            <p>Total Students: ${students.length}</p>
            <p>Present: ${present}</p>
            <p>Absent: ${absent}</p>
            <p>Not Marked: ${students.length - records.length}</p>
        `;

        table.innerHTML = students.map(student => {
            const status = attendanceMap[student.id] || "Not Marked";

            return `
                <tr>
                    <td>${escapeHTML(student.roll_number)}</td>
                    <td>${escapeHTML(student.name)}</td>
                    <td>${escapeHTML(student.section || "")}</td>
                    <td>${escapeHTML(status)}</td>
                </tr>
            `;
        }).join("");

    } catch (error) {
        summary.textContent = "Unable to generate report. Check the server.";
        table.innerHTML = "";
    }
}


// START APPLICATION
async function startApp() {
    document.getElementById("attendanceDate").value = getToday();
    document.getElementById("reportDate").value = getToday();

    await updateDashboard();
    await renderStudents();
    await renderAttendance();
    await renderReports();
}

startApp();
