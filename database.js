
const Database = require("better-sqlite3");

// Create or open our database file
const db = new Database("attendease.db");

// Enable relationships between tables
db.pragma("foreign_keys = ON");

// Create the students table
db.exec(`
    CREATE TABLE IF NOT EXISTS students (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL
    );
`);

// Create the attendance table
db.exec(`
    CREATE TABLE IF NOT EXISTS attendance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        student_id TEXT NOT NULL,
        attendance_date TEXT NOT NULL,
        status TEXT NOT NULL CHECK (
            status IN ('Present', 'Absent', 'Late')
        ),

        FOREIGN KEY (student_id) REFERENCES students(id),

        UNIQUE (student_id, attendance_date)
    );
`);

console.log("Database and tables are ready!");

module.exports = db;
