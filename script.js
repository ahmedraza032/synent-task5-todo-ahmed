const STORAGE_KEY = "northstar-tasks";

const taskForm = document.querySelector("#task-form");
const taskInput = document.querySelector("#task-input");
const taskPriority = document.querySelector("#task-priority");
const taskList = document.querySelector("#task-list");
const emptyState = document.querySelector("#empty-state");
const totalCount = document.querySelector("#total-count");
const completedCount = document.querySelector("#completed-count");
const openCount = document.querySelector("#open-count");
const clearCompletedButton = document.querySelector("#clear-completed");
const filterButtons = document.querySelectorAll(".filter-button");

let tasks = loadTasks();
let activeFilter = window.localStorage.getItem("northstar-filter") || "all";

const priorityOrder = {
  high: 0,
  medium: 1,
  low: 2,
};

function loadTasks() {
  try {
    const storedTasks = window.localStorage.getItem(STORAGE_KEY);
    return storedTasks ? JSON.parse(storedTasks) : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function savePreferences() {
  window.localStorage.setItem("northstar-filter", activeFilter);
}

function createTask(text) {
  return {
    id: window.crypto?.randomUUID?.() || String(Date.now()),
    text,
    priority: taskPriority.value,
    completed: false,
    createdAt: new Date().toISOString(),
  };
}

function getSortedTasks(list) {
  return [...list].sort((firstTask, secondTask) => {
    if (firstTask.completed !== secondTask.completed) {
      return Number(firstTask.completed) - Number(secondTask.completed);
    }

    const priorityDelta =
      priorityOrder[firstTask.priority] - priorityOrder[secondTask.priority];
    if (priorityDelta !== 0) {
      return priorityDelta;
    }

    return new Date(secondTask.createdAt) - new Date(firstTask.createdAt);
  });
}

function updateCounters() {
  const completed = tasks.filter((task) => task.completed).length;
  totalCount.textContent = tasks.length;
  completedCount.textContent = completed;
  openCount.textContent = tasks.length - completed;
}

function getVisibleTasks() {
  let visibleTasks = tasks;

  if (activeFilter === "active") {
    visibleTasks = visibleTasks.filter((task) => !task.completed);
  }

  if (activeFilter === "completed") {
    visibleTasks = visibleTasks.filter((task) => task.completed);
  }

  return getSortedTasks(visibleTasks);
}

function updateEmptyState() {
  const visibleTasks = getVisibleTasks();

  if (!tasks.length) {
    emptyState.textContent = "No tasks yet. Add one to get started.";
  } else if (!visibleTasks.length && activeFilter === "active") {
    emptyState.textContent =
      "Everything is complete. Time to add a fresh task.";
  } else if (!visibleTasks.length && activeFilter === "completed") {
    emptyState.textContent = "No completed tasks yet.";
  } else {
    emptyState.textContent = "No tasks yet. Add one to get started.";
  }

  emptyState.hidden =
    visibleTasks.length > 0 || (!tasks.length && activeFilter === "all");
}

function renderTasks() {
  taskList.innerHTML = "";
  const visibleTasks = getVisibleTasks();

  visibleTasks.forEach((task) => {
    const item = document.createElement("li");
    item.className = `task-item${task.completed ? " is-complete" : ""}`;
    item.dataset.id = task.id;

    const label = document.createElement("label");
    label.className = "task-label";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.completed;
    checkbox.addEventListener("change", () => toggleTask(task.id));

    const text = document.createElement("span");
    text.textContent = task.text;

    const priority = document.createElement("span");
    priority.className = `priority-badge priority-${task.priority}`;
    priority.textContent = `${task.priority} priority`;

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    const content = document.createElement("div");
    content.className = "task-content";
    content.append(text, priority);

    label.append(checkbox, content);
    item.append(label, deleteButton);
    taskList.append(item);
  });

  updateEmptyState();
  updateCounters();
}

function setFilter(filter) {
  activeFilter = filter;
  savePreferences();

  filterButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === filter);
  });

  renderTasks();
}

function addTask(text) {
  tasks = [createTask(text), ...tasks];
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task,
  );
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);
  saveTasks();
  renderTasks();
}

taskForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const taskText = taskInput.value.trim();

  if (!taskText) {
    taskInput.focus();
    return;
  }

  addTask(taskText);
  taskInput.value = "";
  taskPriority.value = "medium";
  taskInput.focus();
});

clearCompletedButton.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveTasks();
  renderTasks();
});

filterButtons.forEach((button) => {
  button.addEventListener("click", () => setFilter(button.dataset.filter));
});

document.addEventListener("keydown", (event) => {
  const isTypingField = ["INPUT", "TEXTAREA", "SELECT"].includes(
    document.activeElement?.tagName || "",
  );

  if (event.key === "/" && !isTypingField) {
    event.preventDefault();
    taskInput.focus();
  }

  if ((event.metaKey || event.ctrlKey) && ["1", "2", "3"].includes(event.key)) {
    event.preventDefault();

    const shortcutFilter = {
      1: "all",
      2: "active",
      3: "completed",
    }[event.key];

    setFilter(shortcutFilter);
  }
});

renderTasks();
