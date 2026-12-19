const ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const JS_DAY = {
  sunday: 0,
  monday: 1,
  tuesday: 2,
  wednesday: 3,
  thursday: 4,
  friday: 5,
  saturday: 6
};

const TT_KEY = "timetable";
const SUBJ_KEY = "subjects";
const MULTI_TT_KEY = "attendance_timetables";
const CURRENT_TT_KEY = "attendance_current_timetable";

const defaultTimetable = {
  monday: [],
  tuesday: [],
  wednesday: [],
  thursday: [],
  friday: [],
  saturday: [],
  sunday: []
};

let currentTT = null;
// ---------- BASIC STORAGE ----------

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));

    // Keep the selected timetable's data updated.
    if (
      typeof currentTT !== "undefined" &&
      currentTT &&
      ["timetable", "subjects", "records", "notes", "target"].includes(key)
    ) {
      saveCurrentTimetableData();
    }
  } catch (e) {
    console.error("Storage error:", e);
  }
}

// ---------- TIMETABLE COLLECTION ----------

function createId() {
  return "tt_" + Date.now() + "_" + Math.random().toString(36).slice(2, 7);
}

function copyData(data) {
  return JSON.parse(JSON.stringify(data));
}

function createTimetableData() {
  return {
    timetable: copyData(defaultTimetable),
    subjects: [],
    records: {},
    notes: {},
    target: 75
  };
}

function namesInData(data) {
  const names = new Set();

  ORDER.forEach(function (day) {
    (data.timetable[day] || []).forEach(function (name) {
      names.add(name);
    });
  });

  return Array.from(names);
}

function createTimetable(name) {
  name = String(name || "").trim();

  if (!name) return null;

  if (timetables.some(function (tt) {
    return tt.name.toLowerCase() === name.toLowerCase();
  })) {
    alert("A timetable with this name already exists.");
    return null;
  }

  const tt = {
    id: createId(),
    name: name,
    active: true,
    data: createTimetableData()
  };

  timetables.push(tt);
  saveTimetableList();

  selectTimetable(tt.id);

  return tt;
}

function saveTimetableList() {
  localStorage.setItem(MULTI_TT_KEY, JSON.stringify(timetables));
}

function saveCurrentTimetableData() {
  if (!currentTT) return;

  currentTT.data = {
    timetable: copyData(timetable),
    subjects: copyData(subjects),
    records: copyData(records),
    notes: copyData(notes),
    target: TARGET
  };

  saveTimetableList();
}

function renameTimetable(id, newName) {
  newName = String(newName || "").trim();

  if (!newName) return false;

  const tt = timetables.find(function (item) {
    return item.id === id;
  });

  if (!tt) return false;

  const duplicate = timetables.some(function (item) {
    return item.id !== id &&
      item.name.toLowerCase() === newName.toLowerCase();
  });

  if (duplicate) {
    alert("A timetable with this name already exists.");
    return false;
  }

  tt.name = newName;
  saveTimetableList();

  return true;
}

function toggleTimetable(id) {
  const tt = timetables.find(function (item) {
    return item.id === id;
  });

  if (!tt) return;

  tt.active = !tt.active;
  saveTimetableList();
}

function deleteTimetable(id) {
  if (timetables.length <= 1) {
    alert("You must keep at least one timetable.");
    return false;
  }

  const tt = timetables.find(function (item) {
    return item.id === id;
  });

  if (!tt) return false;

  if (!confirm('Delete "' + tt.name + '" and all its attendance data?')) {
    return false;
  }

  timetables = timetables.filter(function (item) {
    return item.id !== id;
  });

  if (currentTT && currentTT.id === id) {
    selectTimetable(timetables[0].id);
  }

  saveTimetableList();

  return true;
}

// ---------- INITIAL MIGRATION ----------

// Load the original app's data.
let timetable = load(TT_KEY, copyData(defaultTimetable));
let marks = load("marks", {});
let subjects = load(SUBJ_KEY, null);
let notes = load("notes", {});
let records = load("records", null);

if (subjects === null) {
  subjects = namesInData({
    timetable: timetable
  });

  save(SUBJ_KEY, subjects);
}

// Convert old marks into attendance records if needed.
if (records === null) {
  records = {};

  Object.keys(marks).forEach(function (key) {
    const mark = marks[key];
    const date = key.split("|")[0];

    if (!mark || !mark.subject) return;

    const recordKey = date + "|" + mark.subject;

    if (!records[recordKey]) {
      records[recordKey] = { periods: [] };
    }

    records[recordKey].periods.push(mark.status);
  });

  save("records", records);
}

let TARGET = load("target", 75);

if (typeof TARGET !== "number" || TARGET < 1 || TARGET > 99) {
  TARGET = 75;
}

// Create the first timetable using the existing data.
let timetables = load(MULTI_TT_KEY, null);

if (!Array.isArray(timetables) || timetables.length === 0) {
  timetables = [{
    id: "default",
    name: "My timetable",
    active: true,
    data: {
      timetable: copyData(timetable),
      subjects: copyData(subjects),
      records: copyData(records),
      notes: copyData(notes),
      target: TARGET
    }
  }];

  saveTimetableList();
}


function selectTimetable(id) {
  const tt = timetables.find(function (item) {
    return item.id === id;
  });

  if (!tt) return false;

  if (currentTT && currentTT.id !== id) {
    saveCurrentTimetableData();
  }

  currentTT = tt;

  timetable = copyData(tt.data.timetable || defaultTimetable);
  subjects = copyData(tt.data.subjects || []);
  records = copyData(tt.data.records || {});
  notes = copyData(tt.data.notes || {});
  TARGET = Number(tt.data.target) || 75;

  localStorage.setItem(CURRENT_TT_KEY, id);

  // Keep the original storage keys compatible with old pages.
  localStorage.setItem(TT_KEY, JSON.stringify(timetable));
  localStorage.setItem(SUBJ_KEY, JSON.stringify(subjects));
  localStorage.setItem("records", JSON.stringify(records));
  localStorage.setItem("notes", JSON.stringify(notes));
  localStorage.setItem("target", JSON.stringify(TARGET));

  return true;
}

// Select timetable from URL, or use the previously selected one.
const storeParams = new URLSearchParams(location.search);

const requestedTT = storeParams.get("tt");
const savedTT = load(CURRENT_TT_KEY, null);

const initialTT =
  timetables.find(function (tt) {
    return tt.id === requestedTT;
  }) ||
  timetables.find(function (tt) {
    return tt.id === savedTT;
  }) ||
  timetables[0];

selectTimetable(initialTT.id);

// ---------- ORIGINAL SUBJECT FUNCTIONS ----------

function namesInTimetable() {
  const set = new Set();

  ORDER.forEach(function (day) {
    (timetable[day] || []).forEach(function (name) {
      set.add(name);
    });
  });

  return Array.from(set);
}

function allSubjects() {
  const set = new Set(subjects.concat(namesInTimetable()));
  return Array.from(set).sort();
}

// ---------- ATTENDANCE RECORDS ----------

function recKey(date, subject) {
  return date + "|" + subject;
}

function dayNameOf(date) {
  const parts = date.split("-");
  const weekday = new Date(
    parts[0],
    parts[1] - 1,
    parts[2]
  ).getDay();

  return ORDER.find(function (name) {
    return JS_DAY[name] === weekday;
  });
}

function plannedPeriods(subject, dayName) {
  const count = (timetable[dayName] || []).filter(function (name) {
    return name === subject;
  }).length;

  return new Array(Math.max(1, count)).fill("");
}

function getPeriods(date, subject) {
  const record = records[recKey(date, subject)];

  return record
    ? record.periods.slice()
    : plannedPeriods(subject, dayNameOf(date));
}

function setPeriods(date, subject, periods) {
  records[recKey(date, subject)] = {
    periods: periods
  };

  save("records", records);
}

function clearRecord(date, subject) {
  delete records[recKey(date, subject)];
  save("records", records);
}

// Remove a subject from one particular day's timetable.
// Attendance records are NOT deleted.
function removeSubjectFromDay(dayName, subject) {
  if (!ORDER.includes(dayName)) return false;

  const daySubjects = timetable[dayName] || [];
  const index = daySubjects.indexOf(subject);

  if (index === -1) return false;

  // Remove only the timetable entry.
  daySubjects.splice(index, 1);

  timetable[dayName] = daySubjects;

  // Save timetable without touching attendance records.
  save("timetable", timetable);

  return true;
}

function summary(periods) {
  let attended = 0;
  let marked = 0;

  periods.forEach(function (status) {
    if (status === "p") {
      attended++;
      marked++;
    } else if (status === "a") {
      marked++;
    }
  });

  let cls = "s-some";

  if (marked === 0) cls = "s-none";
  else if (attended === periods.length) cls = "s-all";
  else if (attended === 0) cls = "s-zero";

  return {
    attended: attended,
    marked: marked,
    held: periods.length,
    cls: cls
  };
}

// ---------- BACKUP ----------

function backupAge() {
  const time = load("lastBackup", null);

  if (!time) return null;

  return Math.floor((Date.now() - time) / 86400000);
}

// ---------- ATTENDANCE TARGET ----------

function setTarget(value) {
  TARGET = value;
  save("target", value);
}

// ---------- SERVICE WORKER ----------

// ---------- SERVICE WORKER ----------

if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {

    const isPagesFolder = location.pathname.includes("/pages/");

    const workerPath = isPagesFolder
      ? "../sw.js"
      : "sw.js";

    navigator.serviceWorker.register(workerPath)
      .catch(function (error) {
        console.log("Service worker registration failed:", error);
      });

  });
}

// Get currently selected timetable
function getCurrentTimetable() {
    return currentTT;
}