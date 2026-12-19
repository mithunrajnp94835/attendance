// ---------- HTML ELEMENTS ----------

const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");
const exportBtn = document.getElementById("exportBtn");
const copyBtn = document.getElementById("copyBtn");
const importBtn = document.getElementById("importBtn");
const fileInput = document.getElementById("fileInput");
const pasteBox = document.getElementById("pasteBox");
const pasteBtn = document.getElementById("pasteBtn");

// ---------- DATE ----------

function todayStr() {
  const d = new Date();

  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}

// ---------- STATUS MESSAGE ----------

function say(text, good) {
  resultEl.textContent = text;
  resultEl.className = "backup-status " + (good ? "ok" : "bad");
}

// ---------- BUILD BACKUP ----------

function makeBackup() {

  // Make sure the latest changes are stored.
  saveCurrentTimetableData();

  return {
    app: "attendance-tracker",
    version: 2,
    exportedAt: new Date().toISOString(),

    data: {
      timetables: copyData(timetables),
      currentTimetableId: currentTT.id
    }
  };
}

// ---------- BACKUP STATUS ----------

function markBackedUp() {
  save("lastBackup", Date.now());
  showStatus();
}

function showStatus() {
  const age = backupAge();

  if (age === null) {
    statusEl.textContent = "No backup yet. Make one now.";
    statusEl.className = "backup-status bad";
  } else {
    statusEl.textContent = age === 0
      ? "Last backup: today"
      : "Last backup: " + age + " day" +
        (age === 1 ? "" : "s") + " ago";

    statusEl.className = "backup-status " +
      (age > 7 ? "bad" : "ok");
  }
}

// ---------- DOWNLOAD FILE ----------

function downloadFile(json, name) {
  const url = URL.createObjectURL(
    new Blob([json], { type: "application/json" })
  );

  const a = document.createElement("a");

  a.href = url;
  a.download = name;

  document.body.appendChild(a);
  a.click();
  a.remove();

  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 10000);
}

// ---------- EXPORT BACKUP ----------

async function exportBackup() {
  const json = JSON.stringify(makeBackup(), null, 2);

  const name = "attendance-backup-" + todayStr() + ".json";

  // 1. Desktop: Save as window
  if (window.showSaveFilePicker) {
    try {
      const handle = await window.showSaveFilePicker({
        suggestedName: name,
        types: [{
          description: "Backup file",
          accept: {
            "application/json": [".json"]
          }
        }]
      });

      const w = await handle.createWritable();

      await w.write(json);
      await w.close();

      markBackedUp();
      say("Saved.", true);

      return;

    } catch (e) {
      if (e.name === "AbortError") {
        say("Cancelled. Nothing was saved.", false);
        return;
      }
    }
  }

  // 2. Phones: Share sheet
  const file = new File(
    [json],
    name,
    { type: "application/json" }
  );

  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: "Attendance backup"
      });

      markBackedUp();

      say(
        "Done. Check that you saved the file somewhere safe.",
        true
      );

      return;

    } catch (e) {
      if (e.name === "AbortError") {
        say("Cancelled. Nothing was saved.", false);
        return;
      }
    }
  }

  // 3. Normal download
  downloadFile(json, name);

  markBackedUp();

  say("Downloaded to your Downloads folder as " + name + ".", true);
}

// ---------- COPY BACKUP ----------

function copyBackup() {
  const json = JSON.stringify(makeBackup());

  navigator.clipboard.writeText(json)
    .then(function () {
      markBackedUp();

      say(
        "Copied. Save it somewhere safe.",
        true
      );
    })
    .catch(function () {
      say(
        "Copying was blocked. Use Export backup file instead.",
        false
      );
    });
}

// ---------- VALIDATE BACKUP ----------

function checkBackup(obj) {
  if (!obj || obj.app !== "attendance-tracker" || !obj.data) {
    return false;
  }

  // Version 2: multiple timetables
  if (obj.version === 2) {
    return Array.isArray(obj.data.timetables) &&
      obj.data.timetables.length > 0 &&
      obj.data.timetables.every(function (tt) {
        return tt &&
          typeof tt.id === "string" &&
          typeof tt.name === "string" &&
          tt.data &&
          tt.data.timetable &&
          typeof tt.data.timetable === "object" &&
          Array.isArray(tt.data.subjects) &&
          tt.data.records &&
          typeof tt.data.records === "object" &&
          tt.data.notes &&
          typeof tt.data.notes === "object";
      });
  }

  // Version 1: original single-timetable backup
  if (obj.version === 1) {
    return obj.data.timetable &&
      typeof obj.data.timetable === "object" &&
      Array.isArray(obj.data.subjects) &&
      obj.data.records &&
      typeof obj.data.records === "object" &&
      obj.data.notes &&
      typeof obj.data.notes === "object";
  }

  return false;
}

// ---------- CONVERT OLD BACKUP ----------

function convertOldBackup(obj) {
  const data = obj.data;

  let target = Number(data.target);

  if (!target || target < 1 || target > 99) {
    target = 75;
  }

  return {
    timetables: [{
      id: "default",
      name: "My timetable",
      active: true,

      data: {
        timetable: data.timetable,
        subjects: data.subjects,
        records: data.records,
        notes: data.notes,
        target: Math.round(target)
      }
    }],

    currentTimetableId: "default"
  };
}

// ---------- RESTORE BACKUP ----------

function applyBackup(text) {
  let obj;

  try {
    obj = JSON.parse(text);
  } catch (e) {
    alert("That is not a valid backup.");
    return;
  }

  if (!checkBackup(obj)) {
    alert("That is not a supported attendance backup file.");
    return;
  }

  let restored;

  if (obj.version === 1) {
    restored = convertOldBackup(obj);
  } else {
    restored = {
      timetables: obj.data.timetables,
      currentTimetableId: obj.data.currentTimetableId
    };
  }

  const count = restored.timetables.length;

  const when = obj.exportedAt
    ? obj.exportedAt.slice(0, 10)
    : "an unknown date";

  if (!confirm(
    "Replace ALL data in this app with the backup from " +
    when + " (" + count + " timetable" +
    (count === 1 ? "" : "s") + ")?"
  )) {
    return;
  }

  // Save a safety copy of the current application.
  const safetyBackup = makeBackup();

  localStorage.setItem(
    "preImportBackup",
    JSON.stringify(safetyBackup)
  );

  // Restore all timetables.
  localStorage.setItem(
    MULTI_TT_KEY,
    JSON.stringify(restored.timetables)
  );

  // Restore selected timetable.
  const selected = restored.timetables.find(function (tt) {
    return tt.id === restored.currentTimetableId;
  }) || restored.timetables[0];

  localStorage.setItem(
    CURRENT_TT_KEY,
    selected.id
  );

  // Update legacy storage keys for compatibility.
  localStorage.setItem(
    TT_KEY,
    JSON.stringify(selected.data.timetable)
  );

  localStorage.setItem(
    SUBJ_KEY,
    JSON.stringify(selected.data.subjects)
  );

  localStorage.setItem(
    "records",
    JSON.stringify(selected.data.records)
  );

  localStorage.setItem(
    "notes",
    JSON.stringify(selected.data.notes)
  );

  localStorage.setItem(
    "target",
    JSON.stringify(selected.data.target)
  );

  alert("Backup restored successfully.");

  // Return to the new dashboard.
  location.href = "../index.html";
}

// ---------- BUTTON EVENTS ----------

exportBtn.addEventListener("click", function () {
  exportBackup().catch(function (e) {
    say("Export failed: " + e.message, false);
  });
});

copyBtn.addEventListener("click", copyBackup);

importBtn.addEventListener("click", function () {
  fileInput.click();
});

fileInput.addEventListener("change", function () {
  const f = fileInput.files[0];

  if (!f) return;

  const reader = new FileReader();

  reader.onload = function () {
    applyBackup(reader.result);
  };

  reader.readAsText(f);

  fileInput.value = "";
});

pasteBtn.addEventListener("click", function () {
  const text = pasteBox.value.trim();

  if (text === "") return;

  applyBackup(text);
});

// ---------- INITIAL LOAD ----------

showStatus();