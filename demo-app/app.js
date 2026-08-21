/* Tasklight — tiny local-first task list. No deps, no build step.
   State: [{ id, title, done }] in localStorage. */

const STORE_KEY = "tasklight.tasks.v1";

const Store = {
  load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      return Array.isArray(data) ? data.filter(t => t && typeof t.title === "string") : [];
    } catch {
      return [];
    }
  },
  save(tasks) {
    localStorage.setItem(STORE_KEY, JSON.stringify(tasks));
  },
};

/* Testing hook (documented in AGENTS.md): ?seed=<urlencoded JSON [[title, done], ...]>
   replaces stored state on load, so screenshots and E2E runs are deterministic. */
function applySeed() {
  const seed = new URLSearchParams(location.search).get("seed");
  if (seed === null) return;
  try {
    const rows = JSON.parse(seed);
    const tasks = rows.map(([title, done], i) => ({
      id: `seed-${i}`,
      title: String(title),
      done: Boolean(done),
    }));
    Store.save(tasks);
  } catch {
    console.warn("tasklight: ignoring malformed ?seed=");
  }
}

let tasks = [];
let filter = "all";

const $list = document.getElementById("task-list");
const $empty = document.getElementById("empty-state");
const $count = document.getElementById("count-label");
const $composer = document.getElementById("composer");
const $input = document.getElementById("task-input");
const $panel = document.getElementById("progress-panel");
const $ring = document.getElementById("progress-ring");
const $pct = document.getElementById("progress-pct");
const $clear = document.getElementById("clear-done");

function visibleTasks() {
  if (filter === "active") return tasks.filter(t => !t.done);
  if (filter === "done") return tasks.filter(t => t.done);
  return tasks;
}

function render() {
  const visible = visibleTasks();
  $list.innerHTML = "";
  for (const task of visible) {
    const li = document.createElement("li");
    li.className = "task" + (task.done ? " is-done" : "");
    li.dataset.id = task.id;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", `Mark "${task.title}" ${task.done ? "not done" : "done"}`);

    const title = document.createElement("span");
    title.className = "title";
    title.textContent = task.title;

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove";
    remove.textContent = "✕";
    remove.setAttribute("aria-label", `Delete "${task.title}"`);

    li.append(checkbox, title, remove);
    $list.append(li);
  }
  $empty.hidden = tasks.length > 0;
  const n = tasks.length;
  $count.textContent = `${n} task${n === 1 ? "" : "s"}`;

  // Progress panel: % of ALL tasks done, regardless of the active filter.
  const doneCount = tasks.filter(t => t.done).length;
  const pct = tasks.length ? Math.round((doneCount / tasks.length) * 100) : 0;
  $panel.hidden = tasks.length === 0;
  $ring.style.setProperty("--pct", `${pct}%`);
  $pct.textContent = `${pct}%`;
  $clear.disabled = doneCount === 0;
}

function addTask(title) {
  tasks.push({ id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title, done: false });
  Store.save(tasks);
  render();
}

$composer.addEventListener("submit", e => {
  e.preventDefault();
  const title = $input.value.trim();
  if (!title) return;
  addTask(title);
  $input.value = "";
  $input.focus();
});

$list.addEventListener("click", e => {
  const li = e.target.closest(".task");
  if (!li) return;
  const task = tasks.find(t => t.id === li.dataset.id);
  if (!task) return;
  if (e.target.matches('input[type="checkbox"]')) {
    task.done = e.target.checked;
  } else if (e.target.matches(".remove")) {
    tasks = tasks.filter(t => t.id !== task.id);
  } else {
    return;
  }
  Store.save(tasks);
  render();
});

$clear.addEventListener("click", () => {
  tasks = tasks.filter(t => !t.done);
  Store.save(tasks);
  render();
  $input.focus();
});

document.querySelector(".filters").addEventListener("click", e => {
  const chip = e.target.closest(".chip");
  if (!chip) return;
  filter = chip.dataset.filter;
  for (const c of document.querySelectorAll(".chip")) {
    c.classList.toggle("is-active", c === chip);
  }
  render();
});

applySeed();
tasks = Store.load();
render();
