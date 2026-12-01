
from flask import Flask, render_template, request, jsonify
from database import get_connection
import mysql.connector

app = Flask(__name__)


# Open the website
@app.route("/")
def home():
    return render_template("index.html")


# Get all students
@app.route("/api/students", methods=["GET"])
def get_students():
    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    cursor.execute("SELECT * FROM students ORDER BY id DESC")
    students = cursor.fetchall()

    cursor.close()
    conn.close()

    return jsonify(students)


# Add a student

@app.route("/api/students", methods=["POST"])
def add_student():
    data = request.json

    conn = get_connection()
    cursor = conn.cursor()

    try:
        sql = """
            INSERT INTO students (roll_number, name, section)
            VALUES (%s, %s, %s)
        """

        cursor.execute(sql, (
            data["roll"],
            data["name"],
            data.get("section", "")
        ))

        conn.commit()
        return jsonify({"message": "Student added successfully"})

    except mysql.connector.IntegrityError:
        return jsonify({"error": "Roll number already exists"}), 400

    finally:
        cursor.close()
        conn.close()

# Delete a student
@app.route("/api/students/<int:student_id>", methods=["DELETE"])
def delete_student(student_id):
    conn = get_connection()
    cursor = conn.cursor()

    cursor.execute(
        "DELETE FROM students WHERE id = %s",
        (student_id,)
    )

    conn.commit()

    cursor.close()
    conn.close()

    return jsonify({"message": "Student deleted"})


# Get attendance for a date
@app.route("/api/attendance", methods=["GET"])
def get_attendance():
    date = request.args.get("date")

    conn = get_connection()
    cursor = conn.cursor(dictionary=True)

    sql = """
        SELECT student_id, status
        FROM attendance
        WHERE attendance_date = %s
    """

    cursor.execute(sql, (date,))
    records = cursor.fetchall()

    cursor.close()
    conn.close()

    return jsonify(records)


# Save attendance
@app.route("/api/attendance", methods=["POST"])
def save_attendance():
    data = request.json
    date = data["date"]
    records = data["records"]

    conn = get_connection()
    cursor = conn.cursor()

    sql = """
        INSERT INTO attendance (student_id, attendance_date, status)
        VALUES (%s, %s, %s)
        ON DUPLICATE KEY UPDATE status = VALUES(status)
    """

    for record in records:
        cursor.execute(sql, (
            record["student_id"],
            date,
            record["status"]
        ))

    conn.commit()

    cursor.close()
    conn.close()

    return jsonify({"message": "Attendance saved successfully"})


if __name__ == "__main__":
    app.run(debug=True)
