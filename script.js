/* =====================================================
   BunkSafe — Attendance & Marks Tracker
   Sections:
   1. State (localStorage)
   2. DOM references
   3. Save helpers
   4. Core math (attendance %, marks %, canBunk)
   5. Name handling
   6. Add subject (form submit + validation)
   7. Present / Absent / Delete (event delegation)
   8. Render table + summary
   9. PDF download (beautiful version)
   10. Init
   ===================================================== */

/* ---------- 1. State (localStorage) ---------- */
let studentName = localStorage.getItem("bunksafe_name") || "";
let subjects = JSON.parse(localStorage.getItem("bunksafe_subjects")) || [];

/* ---------- 2. DOM references ---------- */
const nameInput = document.getElementById("studentName");
const saveNameBtn = document.getElementById("saveNameBtn");
const nameStatus = document.getElementById("nameStatus");

const form = document.getElementById("subjectForm");
const tableBody = document.getElementById("tableBody");
const emptyMsg = document.getElementById("emptyMsg");
const errorMsg = document.getElementById("errorMsg");
const summaryEl = document.getElementById("summary");

const downloadBtn = document.getElementById("downloadPdfBtn");
const downloadStatus = document.getElementById("downloadStatus");

/* ---------- 3. Save helpers ---------- */
function saveSubjects() {
    localStorage.setItem("bunksafe_subjects", JSON.stringify(subjects));
}

function saveName() {
    localStorage.setItem("bunksafe_name", studentName);
}

/* ---------- 4. Core math ---------- */
function attendancePct(attended, total) {
    if (total === 0) return 0;
    return (attended / total) * 100;
}

function marksPct(marks, totalMarks) {
    if (totalMarks === 0) return 0;
    return (marks / totalMarks) * 100;
}

// max classes you can still miss while staying >= 75%
// formula: floor((attended - 0.75 * total) / 0.75)
function canBunk(attended, total) {
    const value = (attended - 0.75 * total) / 0.75;
    return Math.floor(value);
}

/* ---------- 5. Name handling ---------- */
saveNameBtn.addEventListener("click", function () {
    const name = nameInput.value.trim();
    if (name === "") {
        nameStatus.textContent = "Please enter a name first.";
        return;
    }
    studentName = name;
    saveName();
    nameStatus.textContent = "Saved: " + studentName;
});

/* ---------- 6. Add subject (form submit + validation) ---------- */
form.addEventListener("submit", function (event) {
    event.preventDefault(); // stop page reload

    const name = document.getElementById("subjectName").value.trim();
    const attended = Number(document.getElementById("attended").value);
    const totalClasses = Number(document.getElementById("totalClasses").value);
    const marks = Number(document.getElementById("marks").value);
    const totalMarks = Number(document.getElementById("totalMarks").value);

    // ---- validation ----
    if (name === "") {
        errorMsg.textContent = "Please enter a subject name.";
        return;
    }
    if (totalClasses <= 0) {
        errorMsg.textContent = "Total classes must be at least 1.";
        return;
    }
    if (attended < 0 || attended > totalClasses) {
        errorMsg.textContent = "Attended classes must be between 0 and total classes.";
        return;
    }
    if (totalMarks <= 0) {
        errorMsg.textContent = "Total marks must be at least 1.";
        return;
    }
    if (marks < 0 || marks > totalMarks) {
        errorMsg.textContent = "Marks must be between 0 and total marks.";
        return;
    }
    errorMsg.textContent = "";

    // ---- add to array ----
    subjects.push({
        name: name,
        attended: attended,
        totalClasses: totalClasses,
        marks: marks,
        totalMarks: totalMarks
    });

    saveSubjects();
    form.reset();
    render();
});

/* ---------- 7. Present / Absent / Delete (event delegation) ---------- */
tableBody.addEventListener("click", function (event) {
    const target = event.target;

    // Delete
    if (target.classList.contains("delete-btn")) {
        const index = Number(target.dataset.index);
        subjects.splice(index, 1);
        saveSubjects();
        render();
        return;
    }

    // Present
    if (target.classList.contains("present")) {
        const index = Number(target.dataset.index);
        subjects[index].attended += 1;
        subjects[index].totalClasses += 1;
        saveSubjects();
        render();
        return;
    }

    // Absent
    if (target.classList.contains("absent")) {
        const index = Number(target.dataset.index);
        subjects[index].totalClasses += 1;
        saveSubjects();
        render();
        return;
    }
});

/* ---------- 8. Render table + summary ---------- */
function render() {
    tableBody.innerHTML = "";

    if (subjects.length === 0) {
        emptyMsg.style.display = "block";
        summaryEl.innerHTML = "";
        return;
    }
    emptyMsg.style.display = "none";

    let totalAttended = 0;
    let totalClassesAll = 0;
    let totalMarksObtained = 0;
    let totalMarksAll = 0;
    let lowCount = 0;

    subjects.forEach(function (s, index) {
        const attPct = attendancePct(s.attended, s.totalClasses).toFixed(1);
        const mkPct = marksPct(s.marks, s.totalMarks).toFixed(1);
        const bunk = canBunk(s.attended, s.totalClasses);

        let bunkText;
        if (bunk < 0) bunkText = "Below 75%";
        else if (bunk === 0) bunkText = "0 (at edge)";
        else bunkText = bunk + " classes";

        totalAttended += s.attended;
        totalClassesAll += s.totalClasses;
        totalMarksObtained += s.marks;
        totalMarksAll += s.totalMarks;
        if (Number(attPct) < 75) lowCount++;

        const row = document.createElement("tr");
        if (Number(attPct) < 75) row.classList.add("low-attendance");

        row.innerHTML = `
      <td>${s.name}</td>
      <td>${attPct}%</td>
      <td>${mkPct}%</td>
      <td>${bunkText}</td>
      <td>
        <button class="att-btn present" data-index="${index}">Present</button>
        <button class="att-btn absent"  data-index="${index}">Absent</button>
      </td>
      <td><button class="delete-btn" data-index="${index}">Delete</button></td>
    `;
        tableBody.appendChild(row);
    });

    // summary cards
    const overallAtt = totalClassesAll
        ? (totalAttended / totalClassesAll * 100).toFixed(1)
        : "0.0";
    const overallMarks = totalMarksAll
        ? (totalMarksObtained / totalMarksAll * 100).toFixed(1)
        : "0.0";

    summaryEl.innerHTML = `
    <div class="summary-item">
      <div class="label">Subjects</div>
      <div class="value">${subjects.length}</div>
    </div>
    <div class="summary-item ${overallAtt < 75 ? 'danger' : ''}">
      <div class="label">Overall attendance</div>
      <div class="value">${overallAtt}%</div>
    </div>
    <div class="summary-item">
      <div class="label">Overall marks</div>
      <div class="value">${overallMarks}%</div>
    </div>
    <div class="summary-item ${lowCount > 0 ? 'danger' : ''}">
      <div class="label">Subjects below 75%</div>
      <div class="value">${lowCount}</div>
    </div>
  `;
}

/* ---------- 9. PDF download (beautiful version) ---------- */
downloadBtn.addEventListener("click", function () {
    if (!studentName) {
        downloadStatus.textContent = "Please save your name first (top section).";
        return;
    }
    if (subjects.length === 0) {
        downloadStatus.textContent = "Add at least one subject before downloading.";
        return;
    }

    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });

    const pageW = 210;
    const margin = 14;
    const contentW = pageW - margin * 2;

    // ---- colors ----
    const navy = [45, 58, 140];
    const green = [46, 158, 91];
    const red = [192, 57, 43];
    const gray = [110, 110, 120];
    const light = [244, 246, 251];
    const white = [255, 255, 255];

    // ---- header bar ----
    doc.setFillColor(...navy);
    doc.rect(0, 0, pageW, 34, "F");

    doc.setTextColor(...white);
    doc.setFontSize(22);
    doc.setFont("helvetica", "bold");
    doc.text("BunkSafe Report", margin, 15);

    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Student: " + studentName, margin, 23);
    doc.text("Generated: " + new Date().toLocaleString(), margin, 29);

    // ---- compute totals ----
    let totalAttended = 0;
    let totalClassesAll = 0;
    let totalMarksObtained = 0;
    let totalMarksAll = 0;
    let lowCount = 0;

    subjects.forEach(function (s) {
        totalAttended += s.attended;
        totalClassesAll += s.totalClasses;
        totalMarksObtained += s.marks;
        totalMarksAll += s.totalMarks;
        if (attendancePct(s.attended, s.totalClasses) < 75) lowCount++;
    });

    const overallAtt = totalClassesAll
        ? (totalAttended / totalClassesAll * 100).toFixed(1) : "0.0";
    const overallMarks = totalMarksAll
        ? (totalMarksObtained / totalMarksAll * 100).toFixed(1) : "0.0";

    // ---- summary cards ----
    let y = 44;
    const cards = [
        { label: "Overall attendance", value: overallAtt + "%", danger: Number(overallAtt) < 75 },
        { label: "Overall marks", value: overallMarks + "%", danger: false },
        { label: "Subjects below 75%", value: String(lowCount), danger: lowCount > 0 }
    ];

    const cardW = (contentW - 8) / 3;
    const cardH = 22;

    cards.forEach(function (c, i) {
        const x = margin + i * (cardW + 4);

        // card background
        doc.setFillColor(...light);
        doc.roundedRect(x, y, cardW, cardH, 2, 2, "F");

        // left accent bar
        doc.setFillColor(...(c.danger ? red : green));
        doc.rect(x, y, 1.5, cardH, "F");

        // label
        doc.setTextColor(...gray);
        doc.setFontSize(8);
        doc.setFont("helvetica", "normal");
        doc.text(c.label, x + 5, y + 8);

        // value
        doc.setTextColor(...(c.danger ? red : navy));
        doc.setFontSize(15);
        doc.setFont("helvetica", "bold");
        doc.text(c.value, x + 5, y + 17);
    });

    y += cardH + 12;

    // ---- table ----
    const cols = {
        subject: margin,
        att: margin + 72,
        total: margin + 92,
        attPct: margin + 112,
        marks: margin + 132,
        bunk: margin + 154
    };

    // table header
    doc.setFillColor(...navy);
    doc.rect(margin, y, contentW, 8, "F");
    doc.setTextColor(...white);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "bold");
    doc.text("Subject", cols.subject, y + 5.5);
    doc.text("Att", cols.att, y + 5.5);
    doc.text("Total", cols.total, y + 5.5);
    doc.text("Att %", cols.attPct, y + 5.5);
    doc.text("Marks %", cols.marks, y + 5.5);
    doc.text("Can bunk", cols.bunk, y + 5.5);

    y += 8;

    // table rows
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");

    subjects.forEach(function (s) {
        const attPct = attendancePct(s.attended, s.totalClasses);
        const mkPct = marksPct(s.marks, s.totalMarks);
        const bunk = canBunk(s.attended, s.totalClasses);
        const isLow = attPct < 75;

        // page break check
        if (y > 270) {
            doc.addPage();
            y = 20;
        }

        // row background if low
        if (isLow) {
            doc.setFillColor(255, 236, 236);
            doc.rect(margin, y, contentW, 8, "F");
        }

        doc.setTextColor(...(isLow ? red : [30, 30, 30]));
        doc.text(String(s.name).substring(0, 30), cols.subject, y + 5.5);
        doc.text(String(s.attended), cols.att, y + 5.5);
        doc.text(String(s.totalClasses), cols.total, y + 5.5);
        doc.text(attPct.toFixed(1) + "%", cols.attPct, y + 5.5);
        doc.text(mkPct.toFixed(1) + "%", cols.marks, y + 5.5);

        let bunkText;
        if (bunk < 0) bunkText = "Below 75%";
        else if (bunk === 0) bunkText = "0 (edge)";
        else bunkText = bunk + " classes";
        doc.text(bunkText, cols.bunk, y + 5.5);

        y += 8;
    });

    // bottom line under table
    doc.setDrawColor(220, 224, 235);
    doc.line(margin, y, margin + contentW, y);
    y += 8;

    // ---- insight box ----
    if (y > 265) { doc.addPage(); y = 20; }

    let bestSubject = null;
    let bestBunk = -1;
    subjects.forEach(function (s) {
        const b = canBunk(s.attended, s.totalClasses);
        if (b > bestBunk) { bestBunk = b; bestSubject = s.name; }
    });

    doc.setFillColor(...light);
    doc.roundedRect(margin, y, contentW, 14, 2, 2, "F");
    doc.setTextColor(...navy);
    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.text("Insight", margin + 5, y + 6);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);

    let insightText;
    if (bestBunk > 0) {
        insightText = "You can still bunk " + bestBunk +
            " class(es) in " + bestSubject + " without falling below 75%.";
    } else if (lowCount > 0) {
        insightText = lowCount + " subject(s) are already below 75%. Attend the next classes.";
    } else {
        insightText = "You're right at the 75% edge. Attend the next class to build a buffer.";
    }
    doc.text(insightText, margin + 5, y + 10.5);

    y += 20;

    // ---- footer ----
    doc.setDrawColor(220, 224, 235);
    doc.line(margin, 285, margin + contentW, 285);
    doc.setTextColor(...gray);
    doc.setFontSize(8);
    doc.text("Generated by BunkSafe", margin, 290);
    doc.text("github.com/YOUR-USERNAME/bunksafe", margin + contentW - 60, 290);

    // ---- save ----
    const safeName = studentName.replace(/[^a-z0-9]/gi, "_");
    doc.save("BunkSafe_" + safeName + ".pdf");

    downloadStatus.textContent = "PDF downloaded! Check your Downloads folder.";
});

/* ---------- 10. Init ---------- */
function init() {
    if (studentName) {
        nameInput.value = studentName;
        nameStatus.textContent = "Saved: " + studentName;
    }
    render();
}

init();