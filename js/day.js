// ---------- URL PARAMETERS ----------

const dayParams = new URLSearchParams(location.search);

const asked = dayParams.get("day");
const day = ORDER.includes(asked) ? asked : "monday";

const timetableId = currentTT.id;

// ---------- HTML ELEMENTS ----------

const title = document.getElementById("dayTitle");
const dateText = document.getElementById("dateText");
const list = document.getElementById("list");
const subjectSelect = document.getElementById("subjectSelect");

// ---------- DATE ----------

function dateOfDay(dayName) {
  const d = new Date();

  const diff = (d.getDay() - JS_DAY[dayName] + 7) % 7;

  d.setDate(d.getDate() - diff);

  const m = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");

  return d.getFullYear() + "-" + m + "-" + dd;
}

const date = dateOfDay(day);

title.textContent = day[0].toUpperCase() + day.slice(1);
dateText.textContent = date;

// ---------- ATTENDANCE CHANGE ----------

function change(name, fn) {
  const periods = getPeriods(date, name);

  fn(periods);

  setPeriods(date, name, periods);

  render();
}

// ---------- REMOVE CLASS ----------

function removeClass(name) {
  if (!confirm(
    'Remove "' + name + '" from ' +
    title.textContent +
    ' timetable?\n\n' +
    'Its attendance records will be preserved in statistics.'
  )) return;

  // Remove from this day's timetable only.
  // Do NOT delete attendance records.
  removeSubjectFromDay(day, name);

  render();
  fillSelect();
}

// ---------- RENDER ATTENDANCE ----------

function render() {
  list.innerHTML = "";

  const names = [];

  (timetable[day] || []).forEach(function (n) {
    if (names.indexOf(n) === -1) {
      names.push(n);
    }
  });

  if (names.length === 0) {
    list.textContent = "No classes on this day. Pick one below.";
    return;
  }

  names.forEach(function (name, i) {
    const periods = getPeriods(date, name);
    const sm = summary(periods);

    const card = document.createElement("div");
    card.className = "subject";

    // Title + attendance badge
    const top = document.createElement("div");
    top.className = "top";

    const t = document.createElement("div");
    t.className = "title";
    t.textContent = (i + 1) + ". " + name;

    const badge = document.createElement("span");
    badge.className = "badge " + sm.cls;
    badge.textContent = sm.attended + "/" + sm.held;

    top.append(t, badge);
    card.appendChild(top);

    // Present / Absent buttons
    periods.forEach(function (status, j) {
      const row = document.createElement("div");
      row.className = "period";

      if (periods.length > 1) {
        const lab = document.createElement("span");
        lab.className = "plabel";
        lab.textContent = "Class " + (j + 1);

        row.appendChild(lab);
      }

      const presentBtn = document.createElement("button");
      presentBtn.className = "present";
      presentBtn.textContent = "Present";

      if (status === "a") {
        presentBtn.classList.add("dim");
      }

      presentBtn.addEventListener("click", function () {
        change(name, function (p) {
          p[j] = p[j] === "p" ? "" : "p";
        });
      });

      const absentBtn = document.createElement("button");
      absentBtn.className = "absent";
      absentBtn.textContent = "Absent";

      if (status === "p") {
        absentBtn.classList.add("dim");
      }

      absentBtn.addEventListener("click", function () {
        change(name, function (p) {
          p[j] = p[j] === "a" ? "" : "a";
        });
      });

      row.append(presentBtn, absentBtn);

      card.appendChild(row);
    });

    // Number of classes
    const ctl = document.createElement("div");
    ctl.className = "ctl";

    const label = document.createElement("span");
    label.textContent = "Classes today";

    const minus = document.createElement("button");
    minus.textContent = "−";
    minus.disabled = periods.length <= 1;

    minus.addEventListener("click", function () {
      change(name, function (p) {
        p.pop();
      });
    });

    const count = document.createElement("span");
    count.className = "ctl-n";
    count.textContent = periods.length;

    const plus = document.createElement("button");
    plus.textContent = "+";
    plus.disabled = periods.length >= 4;

    plus.addEventListener("click", function () {
      change(name, function (p) {
        p.push("");
      });
    });

    ctl.append(label, minus, count, plus);

    card.appendChild(ctl);

    // Remove class
    const removeBtn = document.createElement("button");
    removeBtn.className = "remove";
    removeBtn.textContent = "Remove this class";

    removeBtn.addEventListener("click", function () {
      removeClass(name);
    });

    card.appendChild(removeBtn);

    list.appendChild(card);
  });
}

// ---------- SUBJECT DROPDOWN ----------

function fillSelect() {
  subjectSelect.innerHTML = "";

  const names = allSubjects();

  const first = document.createElement("option");

  first.value = "";

  first.textContent = names.length
    ? "+ Add a class to this day…"
    : "No subjects yet. Create them on the Edit page.";

  subjectSelect.appendChild(first);

  names.forEach(function (n) {
    const o = document.createElement("option");

    o.value = n;
    o.textContent = n;

    subjectSelect.appendChild(o);
  });
}

// ---------- ADD SUBJECT ----------

subjectSelect.addEventListener("change", function () {
  const name = subjectSelect.value;

  subjectSelect.value = "";

  if (name === "") return;

  if ((timetable[day] || []).indexOf(name) !== -1) {
    alert(
      '"' + name +
      '" is already on this day. Use the + button on its card for a second class.'
    );

    return;
  }

  if (!timetable[day]) {
    timetable[day] = [];
  }

  timetable[day].push(name);

  save(TT_KEY, timetable);

  render();
  fillSelect();
});

// ---------- INITIAL LOAD ----------

fillSelect();
render();