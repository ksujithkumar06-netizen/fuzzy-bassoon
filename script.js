const STORAGE_KEY = 'my-todo-list-v1';

const taskInput = document.getElementById('taskInput');
const taskForm = document.getElementById('taskForm');
const pendingTasksEl = document.getElementById('pendingTasks');
const completedTasksEl = document.getElementById('completedTasks');
const pendingCountEl = document.getElementById('pendingCount');
const completedCountEl = document.getElementById('completedCount');

let tasks = loadTasks();
let editingTaskId = null;

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const htmlEntities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    };
    return htmlEntities[char] || char;
  });
}

function formatDateTime(dateValue) {
  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return 'Unknown time';
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(date);
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function loadTasks() {
  try {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (!savedTasks) {
      return [];
    }

    const parsedTasks = JSON.parse(savedTasks);
    return Array.isArray(parsedTasks) ? parsedTasks : [];
  } catch (error) {
    console.error('Error loading tasks from localStorage:', error);
    return [];
  }
}

function updateTaskCounts() {
  const pending = tasks.filter((task) => !task.completed).length;
  const completed = tasks.filter((task) => task.completed).length;

  pendingCountEl.textContent = `${pending} pending`;
  completedCountEl.textContent = `${completed} completed`;
}

function getTaskMarkup(task) {
  const createdText = `Added: ${formatDateTime(task.createdAt)}`;
  const completionText = task.completedAt ? `Completed: ${formatDateTime(task.completedAt)}` : '';

  if (editingTaskId === task.id) {
    return `
      <article class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
        <div class="task-main">
          <input
            class="edit-input"
            type="text"
            value="${escapeHtml(task.text)}"
            data-edit-input="${task.id}"
            aria-label="Edit task text"
          />
        </div>
        <div class="task-meta">${createdText}</div>
        ${task.completed && completionText ? `<div class="task-meta">${completionText}</div>` : ''}
        <div class="task-actions">
          <button class="save-btn" type="button" data-action="save" data-id="${task.id}">Save</button>
          <button class="cancel-btn" type="button" data-action="cancel" data-id="${task.id}">Cancel</button>
        </div>
      </article>
    `;
  }

  return `
    <article class="task-item ${task.completed ? 'completed' : ''}" data-id="${task.id}">
      <div class="task-main">
        <div class="task-text">${escapeHtml(task.text)}</div>
      </div>
      <div class="task-meta">${createdText}</div>
      ${task.completed && completionText ? `<div class="task-meta">${completionText}</div>` : ''}
      <div class="task-actions">
        ${!task.completed ? '<button class="action-btn complete-btn" type="button" data-action="complete" data-id="'+task.id+'">Mark Complete</button>' : ''}
        <button class="action-btn edit-btn" type="button" data-action="edit" data-id="${task.id}">Edit</button>
        <button class="delete-btn" type="button" data-action="delete" data-id="${task.id}">Delete</button>
      </div>
    </article>
  `;
}

function renderTasks() {
  const pendingTasks = tasks.filter((task) => !task.completed);
  const completedTasks = tasks.filter((task) => task.completed);

  pendingTasksEl.innerHTML = pendingTasks.length
    ? pendingTasks.map((task) => getTaskMarkup(task)).join('')
    : '<div class="empty-state">🎉 No pending tasks. You\'re all caught up!</div>';

  completedTasksEl.innerHTML = completedTasks.length
    ? completedTasks.map((task) => getTaskMarkup(task)).join('')
    : '<div class="empty-state">No completed tasks yet.</div>';

  updateTaskCounts();

  if (editingTaskId) {
    const currentField = document.querySelector(`[data-edit-input="${editingTaskId}"]`);
    if (currentField) {
      currentField.focus();
      currentField.setSelectionRange(currentField.value.length, currentField.value.length);
    }
  }
}

function addTask() {
  const text = taskInput.value.trim();

  if (!text) {
    taskInput.focus();
    taskInput.placeholder = 'Please enter a task';
    return;
  }

  const duplicateExists = tasks.some(
    (task) => task.text.trim().toLowerCase() === text.toLowerCase()
  );

  if (duplicateExists) {
    taskInput.value = '';
    taskInput.focus();
    taskInput.placeholder = 'Task already exists';
    return;
  }

  tasks.unshift({
    id: generateId(),
    text,
    completed: false,
    createdAt: new Date().toISOString(),
    completedAt: null
  });

  taskInput.value = '';
  taskInput.placeholder = 'Enter a new task...';
  editingTaskId = null;
  saveTasks();
  renderTasks();
}

function editTask(id) {
  editingTaskId = id;
  renderTasks();
}

function saveEditedTask(id) {
  const input = document.querySelector(`[data-edit-input="${id}"]`);

  if (!input) {
    editingTaskId = null;
    renderTasks();
    return;
  }

  const updatedText = input.value.trim();

  if (!updatedText) {
    input.focus();
    input.select();
    return;
  }

  const duplicateExists = tasks.some(
    (task) => task.id !== id && task.text.trim().toLowerCase() === updatedText.toLowerCase()
  );

  if (duplicateExists) {
    input.focus();
    input.select();
    return;
  }

  const taskToUpdate = tasks.find((task) => task.id === id);

  if (!taskToUpdate) {
    editingTaskId = null;
    renderTasks();
    return;
  }

  taskToUpdate.text = updatedText;
  editingTaskId = null;
  saveTasks();
  renderTasks();
}

function deleteTask(id) {
  tasks = tasks.filter((task) => task.id !== id);

  if (editingTaskId === id) {
    editingTaskId = null;
  }

  saveTasks();
  renderTasks();
}

function toggleComplete(id) {
  const taskToComplete = tasks.find((task) => task.id === id);

  if (!taskToComplete) {
    return;
  }

  taskToComplete.completed = true;
  taskToComplete.completedAt = new Date().toISOString();
  editingTaskId = null;
  saveTasks();
  renderTasks();
}

function handleTaskAction(event) {
  const target = event.target;
  const button = target.closest('button');

  if (!button) {
    return;
  }

  const { action, id } = button.dataset;

  if (!action || !id) {
    return;
  }

  if (action === 'complete') {
    toggleComplete(id);
    return;
  }

  if (action === 'edit') {
    editTask(id);
    return;
  }

  if (action === 'delete') {
    deleteTask(id);
    return;
  }

  if (action === 'save') {
    saveEditedTask(id);
    return;
  }

  if (action === 'cancel') {
    editingTaskId = null;
    renderTasks();
  }
}

taskForm.addEventListener('submit', (event) => {
  event.preventDefault();
  addTask();
});

pendingTasksEl.addEventListener('click', handleTaskAction);
completedTasksEl.addEventListener('click', handleTaskAction);

taskInput.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') {
    event.preventDefault();
    addTask();
  }
});

renderTasks();
