let allCourses = [];
let comparedIds = [];

const searchInput = document.getElementById("search-input");
const levelFilter = document.getElementById("level-filter");
const facultyFilter = document.getElementById("faculty-filter");
const resetBtn = document.getElementById("reset-btn");
const coursesGrid = document.getElementById("courses-grid");
const resultsStatus = document.getElementById("results-status");
const compareContainer = document.getElementById("compare-container");
const compareCountEl = document.getElementById("compare-count");
const clearCompareBtn = document.getElementById("clear-compare-btn");
const detailSection = document.getElementById("detail-section");
const detailTitle = document.getElementById("detail-title");
const detailBody = document.getElementById("detail-body");
const closeDetailBtn = document.getElementById("close-detail-btn");
const checkboxes = document.querySelectorAll(".step-check");
const checklistProgress = document.getElementById("checklist-progress");
const completeAllBtn = document.getElementById("complete-all-btn");
const resetChecklistBtn = document.getElementById("reset-checklist-btn");

function updateChecklist() {
  const checkedCount = [...checkboxes].filter((cb) => cb.checked).length;
  if (checkedCount === checkboxes.length) {
    checklistProgress.textContent = `All ${checkboxes.length} readiness steps completed. Ready for application preparation.`;
  } else {
    checklistProgress.textContent = `${checkedCount} of ${checkboxes.length} readiness steps completed.`;
  }
}

completeAllBtn.addEventListener("click", () => {
  checkboxes.forEach((cb) => {
    cb.checked = true;
  });
  updateChecklist();
});

resetChecklistBtn.addEventListener("click", () => {
  checkboxes.forEach((cb) => {
    cb.checked = false;
  });
  updateChecklist();
});

async function loadCourses() {
  try {
    const response = await fetch("data/courses.json");
    if (!response.ok) {
      throw new Error("Failed to fetch courses.json");
    }
    allCourses = await response.json();
    populateFaculties(allCourses);
    renderCourses(allCourses);
    renderComparison();
  } catch (err) {
    resultsStatus.textContent =
      "Unable to load courses.json automatically. Please run via a local web server (e.g., VS Code Live Server or python -m http.server).";
    console.error(err);
  }
}

function populateFaculties(courses) {
  const faculties = [...new Set(courses.map((c) => c.faculty))];
  faculties.forEach((fac) => {
    const opt = document.createElement("option");
    opt.value = fac;
    opt.textContent = fac;
    facultyFilter.appendChild(opt);
  });
}

function getFilteredCourses() {
  const q = searchInput.value.trim().toLowerCase();
  const level = levelFilter.value;
  const faculty = facultyFilter.value;

  return allCourses.filter((course) => {
    const matchesLevel = level === "ALL" || course.level === level;
    const matchesFaculty = faculty === "ALL" || course.faculty === faculty;
    const matchesQuery =
      !q ||
      course.title.toLowerCase().includes(q) ||
      course.faculty.toLowerCase().includes(q) ||
      course.summary.toLowerCase().includes(q) ||
      course.code.toLowerCase().includes(q);
    return matchesLevel && matchesFaculty && matchesQuery;
  });
}

function renderCourses(courses) {
  coursesGrid.innerHTML = "";
  resultsStatus.textContent = `Showing ${courses.length} of ${allCourses.length} international programmes.`;

  if (courses.length === 0) {
    coursesGrid.innerHTML = `<p class="muted">No matching programmes found. Try another keyword or reset filters.</p>`;
    return;
  }

  courses.forEach((course) => {
    const isCompared = comparedIds.includes(course.id);
    const card = document.createElement("article");
    card.className = "course-card";
    card.innerHTML = `
      <div>
        <div class="course-meta">
          <span>${course.level}</span>
          <span>${course.code}</span>
        </div>
        <h3>${course.title}</h3>
        <p class="muted">${course.faculty}</p>
        <ul class="course-info-list">
          <li><strong>Duration:</strong> ${course.duration}</li>
          <li><strong>Intl. Tuition / Sem:</strong> ${course.tuition_intl_per_sem}</li>
          <li><strong>Intake:</strong> ${course.intake}</li>
        </ul>
      </div>
      <div class="card-actions">
        <button type="button" class="btn btn-primary" data-detail="${course.id}">View Details</button>
        <button type="button" class="btn btn-outline" data-compare="${course.id}">
          ${isCompared ? "Selected" : "Compare"}
        </button>
      </div>
    `;
    coursesGrid.appendChild(card);
  });
}

function showDetails(courseId) {
  const course = allCourses.find((c) => c.id === courseId);
  if (!course) return;

  const highlightsHtml = (course.highlights || [])
    .map((item) => `<span class="highlight-chip">${item}</span>`)
    .join("");

  detailTitle.textContent = `${course.title} (${course.code})`;
  detailBody.innerHTML = `
    <p class="detail-summary">${course.summary}</p>
    <div class="detail-meta-grid">
      <div class="detail-item">
        <span class="detail-label">Faculty</span>
        <span class="detail-value">${course.faculty}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Study Level &amp; Intake</span>
        <span class="detail-value">${course.level} • ${course.intake}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Duration</span>
        <span class="detail-value">${course.duration}</span>
      </div>
      <div class="detail-item">
        <span class="detail-label">Estimated International Tuition</span>
        <span class="detail-value">${course.tuition_intl_per_sem} / semester</span>
      </div>
    </div>
    <div class="detail-block">
      <div class="detail-label">Entry &amp; English Requirements</div>
      <p class="detail-value">${course.entry_req}</p>
    </div>
    <div class="detail-block">
      <div class="detail-label">Programme Highlights</div>
      <div class="highlights-wrap">${highlightsHtml}</div>
    </div>
  `;
  detailSection.classList.remove("hidden");
  detailSection.scrollIntoView({ behavior: "smooth" });
}

function toggleCompare(courseId) {
  if (comparedIds.includes(courseId)) {
    comparedIds = comparedIds.filter((id) => id !== courseId);
  } else {
    if (comparedIds.length >= 2) {
      comparedIds.shift();
    }
    comparedIds.push(courseId);
  }
  renderCourses(getFilteredCourses());
  renderComparison();
}

function renderComparison() {
  compareCountEl.textContent = comparedIds.length;
  const selected = allCourses.filter((c) => comparedIds.includes(c.id));

  if (selected.length === 0) {
    compareContainer.innerHTML = `<p class="muted">No programmes selected for comparison yet. Click <strong>"Compare"</strong> on any course card.</p>`;
    return;
  }

  compareContainer.innerHTML = selected
    .map(
      (c) => `
      <div class="compare-card">
        <h3>${c.title}</h3>
        <p class="muted">${c.level} — ${c.faculty}</p>
        <p><strong>Duration:</strong> ${c.duration}</p>
        <p><strong>Intl. Tuition / Sem:</strong> ${c.tuition_intl_per_sem}</p>
        <p><strong>Intake:</strong> ${c.intake}</p>
        <p><strong>Entry Requirements:</strong> ${c.entry_req}</p>
      </div>
    `
    )
    .join("");
}

function updateChecklist() {
  const checkedCount = [...checkboxes].filter((cb) => cb.checked).length;
  checklistProgress.textContent = `${checkedCount} of ${checkboxes.length} readiness steps completed.`;
}

searchInput.addEventListener("input", () => renderCourses(getFilteredCourses()));
levelFilter.addEventListener("change", () => renderCourses(getFilteredCourses()));
facultyFilter.addEventListener("change", () => renderCourses(getFilteredCourses()));

resetBtn.addEventListener("click", () => {
  searchInput.value = "";
  levelFilter.value = "ALL";
  facultyFilter.value = "ALL";
  renderCourses(getFilteredCourses());
});

coursesGrid.addEventListener("click", (e) => {
  const detailId = e.target.getAttribute("data-detail");
  const compareId = e.target.getAttribute("data-compare");
  if (detailId) showDetails(detailId);
  if (compareId) toggleCompare(compareId);
});

closeDetailBtn.addEventListener("click", () => detailSection.classList.add("hidden"));

clearCompareBtn.addEventListener("click", () => {
  comparedIds = [];
  renderCourses(getFilteredCourses());
  renderComparison();
});

checkboxes.forEach((cb) => cb.addEventListener("change", updateChecklist));

loadCourses();