
const express = require("express");
const db = require("./database");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static("public"));


// GET: Retrieve all students for a particular date
app.get("/api/students", (req, res) => {

    const students = db.prepare(
        "SELECT * FROM students"
    ).all();

    res.json(students);
});


// POST: Register a student
app.post("/api/students", (req, res) => {

    const { id, name } = req.body;

    if (
        typeof id !== "string" ||
        typeof name !== "string" ||
        !id.trim() ||
        !name.trim()
    ) {
        return res.status(400).json({
            error: "Student ID and name are required."
        });
    }

    try {

        db.prepare(
            "INSERT INTO students (id, name) VALUES (?, ?)"
        ).run(id.trim(), name.trim());

        res.status(201).json({
            message: "Student registered successfully!"
        });

    } catch (error) {

        if (error.code === "SQLITE_CONSTRAINT_PRIMARYKEY") {
            return res.status(409).json({
                error: "This student ID already exists."
            });
        }

        res.status(500).json({
            error: "Something went wrong."
        });
    }
});


// GET: Retrieve attendance for a particular date
app.get("/api/attendance", (req, res) => {

    const { date } = req.query;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({
            error: "A valid date is required."
        });
    }

    const records = db.prepare(
        "SELECT * FROM attendance WHERE attendance_date = ?"
    ).all(date);

    res.json(records);
});


// POST: Record attendance
app.post("/api/attendance", (req, res) => {

    const { student_id, attendance_date, status } = req.body;

    const validStatuses = ["Present", "Absent", "Late"];

    if (
        typeof student_id !== "string" ||
        !student_id.trim() ||
        typeof attendance_date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(attendance_date) ||
        !validStatuses.includes(status)
    ) {
        return res.status(400).json({
            error: "Invalid attendance information."
        });
    }

    try {

        db.prepare(`
            INSERT INTO attendance
            (student_id, attendance_date, status)
            VALUES (?, ?, ?)
        `).run(student_id, attendance_date, status);

        res.status(201).json({
            message: "Attendance recorded successfully!"
        });

    } catch (error) {

        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                error: "Attendance has already been recorded for this student today."
            });
        }

        if (error.code === "SQLITE_CONSTRAINT_FOREIGNKEY") {
            return res.status(404).json({
                error: "Student not found."
            });
        }

        res.status(500).json({
            error: "Something went wrong."
        });
    }
});


// Start the server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`AttendEase server running on port ${PORT}`);
});
// GET attendance percentage for every student
app.get("/api/attendance/summary", (req, res) => {
    const summary = db.prepare(`
        SELECT
            s.id,
            s.name,
            COUNT(a.id) AS total_days,
            CASE
                WHEN COUNT(a.id) = 0 THEN 0
                ELSE ROUND(
                    100.0 * SUM(
                        CASE
                            WHEN a.status IN ('Present', 'Late') THEN 1
                            ELSE 0
                        END
                    ) / COUNT(a.id),
                    1
                )
            END AS attendance_percentage
        FROM students s
        LEFT JOIN attendance a ON s.id = a.student_id
        GROUP BY s.id, s.name
    `).all();

    res.json(summary);
});