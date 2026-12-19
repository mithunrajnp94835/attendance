// ======================================
// ATTENDANCE TRACKER - DASHBOARD
// ======================================

const timetableList = document.getElementById("timetableList");
const addTimetableBtn = document.getElementById("addTimetableBtn");
const totalTimetables = document.getElementById("totalTimetables");
const activeTimetables = document.getElementById("activeTimetables");

let draggedCard = null;

// ======================================
// HTML ESCAPE
// ======================================

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
        return {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char];
    });
}

// ======================================
// RENDER DASHBOARD
// ======================================

function renderDashboard() {

    saveCurrentTimetableData();

    timetableList.innerHTML = "";

    totalTimetables.textContent = timetables.length;

    activeTimetables.textContent = timetables.filter(
        tt => tt.active
    ).length;

    if (timetables.length === 0) {
        timetableList.innerHTML = `
            <div class="empty-list">
                <h3>No semesters found</h3>
                <p>Press + to create your first semester.</p>
            </div>
        `;
        return;
    }

    timetables.forEach(function (tt) {

        const card = document.createElement("div");

        card.className = "timetable-card";
        card.dataset.id = tt.id;
        card.draggable = true;
        card.setAttribute("role", "link");
        card.setAttribute("tabindex", "0");
        card.setAttribute("aria-label", "Open " + tt.name);

        card.innerHTML = `

            <div class="tt-main">

                <div class="tt-header">

                    <div class="tt-title-area">

                        <h3>${escapeHTML(tt.name)}</h3>

                        <span class="${tt.active ? "active-status" : "inactive-status"}">
                            ${tt.active ? "ACTIVE" : "INACTIVE"}
                        </span>

                    </div>

                </div>

                <div class="tt-actions">

                    <button
                        class="tt-toggle"
                        data-action="toggle"
                        data-id="${tt.id}">
                        ${tt.active ? "Deactivate" : "Activate"}
                    </button>

                    <button
                        class="tt-rename"
                        data-action="rename"
                        data-id="${tt.id}"
                        title="Rename semester"
                        aria-label="Rename semester">
                        
                    </button>

                    <button
                        class="tt-delete"
                        data-action="delete"
                        data-id="${tt.id}"
                        title="Delete semester">
                        Delete
                    </button>

                </div>

            </div>

        `;

        timetableList.appendChild(card);
    });
}

// ======================================
// OPEN SEMESTER
// ======================================

function openDashboardTimetable(id) {

    if (selectTimetable(id)) {

        window.location.href =
            "pages/timetable.html?tt=" +
            encodeURIComponent(id);

    }
}

// ======================================
// ADD SEMESTER
// ======================================

function addTimetable() {

    const name = prompt("Enter semester name:");

    if (name === null) return;

    if (!name.trim()) {
        alert("Please enter a semester name.");
        return;
    }

    const newTT = createTimetable(name);

    if (newTT) {
        renderDashboard();
    }
}

// ======================================
// RENAME SEMESTER
// ======================================

function renameDashboardTimetable(id) {

    const tt = timetables.find(item => item.id === id);

    if (!tt) return;

    const newName = prompt("Enter new semester name:", tt.name);

    if (newName === null || !newName.trim()) return;

    if (renameTimetable(id, newName)) {
        renderDashboard();
    }
}

// ======================================
// ACTIVATE / DEACTIVATE
// ======================================

function toggleDashboardTimetable(id) {

    toggleTimetable(id);

    renderDashboard();
}

// ======================================
// DELETE SEMESTER
// ======================================

function deleteDashboardTimetable(id) {

    deleteTimetable(id);

    renderDashboard();
}

// ======================================
// CARD CLICK EVENTS
// ======================================

timetableList.addEventListener("click", function (event) {

    const button = event.target.closest("button");

    // Handle individual buttons
    if (button) {

        const action = button.dataset.action;
        const id = button.dataset.id;

        if (action === "rename") {
            renameDashboardTimetable(id);
        }

        else if (action === "toggle") {
            toggleDashboardTimetable(id);
        }

        else if (action === "delete") {
            deleteDashboardTimetable(id);
        }

        return;
    }

    // Clicking anywhere else opens semester
    const card = event.target.closest(".timetable-card");

    if (card) {
        openDashboardTimetable(card.dataset.id);
    }

});

// Keyboard support
timetableList.addEventListener("keydown", function (event) {

    if (event.target.classList.contains("timetable-card") &&
        (event.key === "Enter" || event.key === " ")) {

        event.preventDefault();
        openDashboardTimetable(event.target.dataset.id);

    }

});

// ======================================
// DRAG AND DROP REORDERING
// ======================================

timetableList.addEventListener("dragstart", function (event) {

    const card = event.target.closest(".timetable-card");

    if (!card || event.target.closest("button")) {
        event.preventDefault();
        return;
    }

    draggedCard = card;

    card.classList.add("dragging");

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", card.dataset.id);

});

timetableList.addEventListener("dragover", function (event) {

    event.preventDefault();

    const targetCard = event.target.closest(".timetable-card");

    if (!targetCard || !draggedCard || targetCard === draggedCard) {
        return;
    }

    const rect = targetCard.getBoundingClientRect();

    const after = event.clientY > rect.top + rect.height / 2;

    timetableList.insertBefore(
        draggedCard,
        after ? targetCard.nextSibling : targetCard
    );

});

timetableList.addEventListener("drop", function (event) {

    event.preventDefault();

    // Save the new order
    const newOrder = Array.from(
        timetableList.querySelectorAll(".timetable-card")
    ).map(card => card.dataset.id);

    timetables.sort(function (a, b) {
        return newOrder.indexOf(a.id) - newOrder.indexOf(b.id);
    });

    saveTimetableList();

});

timetableList.addEventListener("dragend", function () {

    if (draggedCard) {
        draggedCard.classList.remove("dragging");
    }

    draggedCard = null;

});

// ======================================
// ADD BUTTON
// ======================================

addTimetableBtn.addEventListener("click", addTimetable);

// ======================================
// INITIAL LOAD
// ======================================

renderDashboard();