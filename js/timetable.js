// ======================================
// TIMETABLE PAGE NAVIGATION
// ======================================

document.addEventListener("DOMContentLoaded", function () {

    const params = new URLSearchParams(window.location.search);
    const ttId = params.get("tt");

    // Get selected timetable
    const selectedTimetable = getCurrentTimetable();

    if (!selectedTimetable) {
        alert("Timetable not found!");
        window.location.href = "../index.html";
        return;
    }

    const selectedId = selectedTimetable.id;

    // Display timetable name
    const title = document.getElementById("semesterTitle");

    if (title) {
        title.textContent = selectedTimetable.name;
    }

    // Weekday navigation
    document.querySelectorAll("[data-day]").forEach(function (link) {

        const day = link.dataset.day;

        link.href = "day.html?day=" +
            encodeURIComponent(day) +
            "&tt=" +
            encodeURIComponent(selectedId);

    });

    // Other navigation buttons
    const editLink = document.getElementById("editLink");
    const statsLink = document.getElementById("statsLink");
    const backupLink = document.getElementById("backupLink");

    if (editLink) {
        editLink.href = "edit.html?tt=" + encodeURIComponent(selectedId);
    }

    if (statsLink) {
        statsLink.href = "statistics.html?tt=" + encodeURIComponent(selectedId);
    }

    if (backupLink) {
        backupLink.href = "backup.html?tt=" + encodeURIComponent(selectedId);
    }

});