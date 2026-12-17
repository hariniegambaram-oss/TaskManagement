const STORAGE_KEY = "taskflow_tasks_v1";

let tasks = loadTasks();
let currentPage = "dashboard";
let currentFilter = "All";

const $ = id => document.getElementById(id);

const taskForm = $("taskForm");
const taskInput = $("taskInput");
const priorityInput = $("priorityInput");
const dueDateInput = $("dueDateInput");
const taskList = $("taskList");
const emptyMessage = $("emptyMessage");
const searchInput = $("searchInput");

function loadTasks() {
  try {
    const saved = JSON.parse(
      localStorage.getItem(STORAGE_KEY) || "[]"
    );
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(tasks)
  );
}

function updateStats() {
  const completed = tasks.filter(
    task => task.completed
  ).length;

  $("totalTasks").textContent = tasks.length;
  $("completedTasks").textContent = completed;
  $("pendingTasks").textContent = tasks.length - completed;
}

function setPage(page) {
  currentPage = page;

  document.querySelectorAll(".nav-link").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const settings = page === "settings";

  $("statsSection").classList.toggle(
    "hidden",
    settings || page !== "dashboard"
  );

  $("taskSection").classList.toggle("hidden", settings);
  $("settingsSection").classList.toggle("hidden", !settings);

  const titles = {
    dashboard: [
      "My Dashboard",
      "Manage your tasks and achieve your goals.",
      "My Tasks",
      "Organize your daily activities"
    ],
    tasks: [
      "My Tasks",
      "View and manage all your tasks.",
      "All Tasks",
      "Keep your tasks organized"
    ],
    upcoming: [
      "Upcoming Tasks",
      "Tasks with a due date today or later.",
      "Upcoming",
      "Your scheduled tasks"
    ],
    settings: [
      "Settings",
      "Customize your TaskFlow experience.",
      "",
      ""
    ]
  };

  const [title, subtitle, sectionTitle, sectionSubtitle] =
    titles[page];

  $("pageTitle").textContent = title;
  $("pageSubtitle").textContent = subtitle;
  $("sectionTitle").textContent = sectionTitle;
  $("sectionSubtitle").textContent = sectionSubtitle;

  $("filters").classList.toggle(
    "hidden",
    page === "upcoming"
  );

  $("taskForm").classList.toggle(
    "hidden",
    page === "upcoming"
  );

  $("searchInput").classList.toggle(
    "hidden",
    page === "upcoming"
  );

  currentFilter = page === "upcoming" ? "All" : currentFilter;

  renderTasks();
}

function visibleTasks() {
  const query = searchInput.value.trim().toLowerCase();

  return tasks.filter(task => {
    const matchesSearch =
      task.text.toLowerCase().includes(query);

    const matchesFilter =
      currentFilter === "All" ||
      (currentFilter === "Completed"
        ? task.completed
        : !task.completed);

    const isUpcoming =
      task.dueDate &&
      task.dueDate >= new Date().toISOString().slice(0, 10);

    return matchesSearch &&
      (currentPage === "upcoming" || matchesFilter) &&
      (currentPage !== "upcoming" || isUpcoming);
  });
}

function renderTasks() {
  taskList.innerHTML = "";

  const shown = visibleTasks();

  shown.forEach(task => {
    const item = document.createElement("li");
    item.className = "task-item";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.completed;

    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      saveTasks();
      updateStats();
      renderTasks();
    });

    const details = document.createElement("div");
    details.className = "task-details";

    const name = document.createElement("span");
    name.className =
      "task-name" + (task.completed ? " done" : "");
    name.textContent = task.text;

    const meta = document.createElement("small");
    meta.className = "task-meta";
    meta.textContent = task.dueDate
      ? "Due: " + task.dueDate
      : "No due date";

    details.append(name, meta);

    const priority = document.createElement("span");
    priority.className = "priority " + task.priority;
    priority.textContent = task.priority;

    const remove = document.createElement("button");
    remove.className = "delete-button";
    remove.type = "button";
    remove.textContent = "Delete";

    remove.addEventListener("click", () => {
      if (
        !$("confirmDeleteToggle").checked ||
        confirm("Delete this task?")
      ) {
        tasks = tasks.filter(
          entry => entry.id !== task.id
        );

        saveTasks();
        updateStats();
        renderTasks();
      }
    });

    item.append(checkbox, details, priority, remove);
    taskList.append(item);
  });

  emptyMessage.classList.toggle(
    "hidden",
    shown.length !== 0
  );

  if (shown.length === 0) {
    emptyMessage.textContent =
      currentPage === "upcoming"
        ? "No upcoming tasks with a due date."
        : "No tasks to show. Add your first task!";
  }
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();

  const text = taskInput.value.trim();

  if (!text) return;

  tasks.unshift({
    id: crypto.randomUUID
      ? crypto.randomUUID()
      : String(Date.now()),
    text,
    priority: priorityInput.value,
    dueDate: dueDateInput.value,
    completed: false
  });

  saveTasks();
  taskForm.reset();
  priorityInput.value = "Medium";

  updateStats();
  setPage("dashboard");
});

document.querySelectorAll(".nav-link").forEach(button => {
  button.addEventListener("click", () => {
    setPage(button.dataset.page);
  });
});

document.querySelectorAll(".filter").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;

    document.querySelectorAll(".filter").forEach(filter => {
      filter.classList.toggle(
        "active",
        filter === button
      );
    });

    renderTasks();
  });
});

searchInput.addEventListener("input", renderTasks);

$("showStatsToggle").addEventListener("change", event => {
  $("statsSection").classList.toggle(
    "hidden",
    !event.target.checked || currentPage !== "dashboard"
  );
});

$("clearCompletedButton").addEventListener("click", () => {
  if (
    tasks.some(task => task.completed) &&
    confirm("Remove all completed tasks?")
  ) {
    tasks = tasks.filter(task => !task.completed);
    saveTasks();
    updateStats();
    renderTasks();
  }
});

updateStats();
setPage("dashboard");