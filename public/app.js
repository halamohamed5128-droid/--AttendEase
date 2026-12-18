
const studentForm = document.getElementById("studentForm");
const studentIdInput = document.getElementById("studentId");
const studentNameInput = document.getElementById("studentName");
const studentTable = document.getElementById("studentTable");
const totalStudents = document.getElementById("totalStudents");
const attendanceDate = document.getElementById("attendanceDate");

let students = [];
let attendanceRecords = [];
let attendanceSummary = [];

// Get today's date in local time
function getToday() {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// Set the default attendance date
attendanceDate.value = getToday();


// Load students, daily attendance and attendance percentages
async function loadData() {
    try {
        const studentResponse = await fetch("/api/students");

        if (!studentResponse.ok) {
            throw new Error("Could not load students.");
        }

        students = await studentResponse.json();

        const date = attendanceDate.value;

        const attendanceResponse = await fetch(
            `/api/attendance?date=${date}`
        );

        if (!attendanceResponse.ok) {
            throw new Error("Could not load attendance.");
        }

        attendanceRecords = await attendanceResponse.json();

        const summaryResponse = await fetch(
            "/api/attendance/summary"
        );

        if (!summaryResponse.ok) {
            throw new Error("Could not load attendance summary.");
        }

        attendanceSummary = await summaryResponse.json();

        displayStudents();

    } catch (error) {
        console.error(error);
        alert("Could not load data from the server.");
    }
}


// Register a student
studentForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const id = studentIdInput.value.trim();
    const name = studentNameInput.value.trim();

    if (!id || !name) {
        alert("Please enter both student ID and name.");
        return;
    }

    try {
        const response = await fetch("/api/students", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ id, name })
        });

        const result = await response.json();

        if (!response.ok) {
            alert(result.error);
            return;
        }

        alert(result.message);
        studentForm.reset();

        await loadData();

    } catch (error) {
        console.error(error);
        alert("Registration failed.");
    }
});


// Change the attendance date
attendanceDate.addEventListener("change", loadData);


// Display students and attendance
function displayStudents() {
    studentTable.innerHTML = "";

    students.forEach(function(student) {
        const row = document.createElement("tr");

        // Student ID
        const idCell = document.createElement("td");
        idCell.textContent = student.id;

        // Student name
        const nameCell = document.createElement("td");
        nameCell.textContent = student.name;

        // Attendance status
        const attendanceCell = document.createElement("td");
        const attendanceSelect = document.createElement("select");

        const options = ["Not marked", "Present", "Absent", "Late"];

        options.forEach(function(status) {
            const option = document.createElement("option");
            option.value = status;
            option.textContent = status;
            attendanceSelect.appendChild(option);
        });

        // Find attendance for the selected date
        const record = attendanceRecords.find(
            item => item.student_id === student.id
        );

        attendanceSelect.value = record ? record.status : "Not marked";

        // Prevent changing already recorded attendance
        attendanceSelect.disabled = Boolean(record);

        attendanceSelect.addEventListener("change", async function() {
            const status = attendanceSelect.value;

            if (status === "Not marked") return;

            try {
                const response = await fetch("/api/attendance", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        student_id: student.id,
                        attendance_date: attendanceDate.value,
                        status: status
                    })
                });

                const result = await response.json();

                if (!response.ok) {
                    alert(result.error);
                    await loadData();
                    return;
                }

                alert(result.message);
                await loadData();

            } catch (error) {
                console.error(error);
                alert("Could not save attendance.");
                await loadData();
            }
        });

        attendanceCell.appendChild(attendanceSelect);

        // Individual attendance percentage
        const percentageCell = document.createElement("td");

        const studentSummary = attendanceSummary.find(
            item => item.id === student.id
        );

        percentageCell.textContent = studentSummary
            ? studentSummary.attendance_percentage + "%"
            : "0%";

        // Add cells to the row
        row.appendChild(idCell);
        row.appendChild(nameCell);
        row.appendChild(attendanceCell);
        row.appendChild(percentageCell);

        studentTable.appendChild(row);
    });

    totalStudents.textContent = students.length;

    updateAttendanceSummary();
}


// Calculate daily attendance statistics
function updateAttendanceSummary() {
    const presentCount = attendanceRecords.filter(
        record => record.status === "Present"
    ).length;

    const absentCount = attendanceRecords.filter(
        record => record.status === "Absent"
    ).length;

    const lateCount = attendanceRecords.filter(
        record => record.status === "Late"
    ).length;

    document.getElementById("presentStudents").textContent = presentCount;
    document.getElementById("absentStudents").textContent = absentCount;
    document.getElementById("lateStudents").textContent = lateCount;
}


// Load data when the page opens
loadData();
