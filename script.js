const STORAGE_KEY = 'kanban';
let todos = loadTodos();

const STATUS_CYCLE = { 'idea': 'in-progress', 'in-progress': 'done', 'done': 'idea' };

function loadTodos() {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    let list = data ? JSON.parse(data) : [];
    return list.map(t => {
      if (t.completed !== undefined) {
        return { id: t.id, text: t.text, status: t.completed ? 'done' : 'idea' };
      }
      return t;
    });
  } catch {
    return [];
  }
}

function saveTodos() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

function addTodo(text, status) {
  todos.push({
    id: Date.now(),
    text: text.trim(),
    status,
  });
  saveTodos();
  render();
}

function cycleStatus(id) {
  const todo = todos.find(t => t.id === id);
  if (todo) {
    todo.status = STATUS_CYCLE[todo.status];
    saveTodos();
    render();
  }
}

function moveTodo(id, targetId, newStatus) {
  const draggedIndex = todos.findIndex(t => t.id === id);
  if (draggedIndex === -1) return;

  const [dragged] = todos.splice(draggedIndex, 1);
  dragged.status = newStatus;

  let insertIndex;
  if (targetId) {
    const targetIndex = todos.findIndex(t => t.id === targetId);
    insertIndex = targetIndex !== -1 ? targetIndex : todos.length;
  } else {
    const nextStatuses = newStatus === 'idea' ? ['in-progress', 'done']
      : newStatus === 'in-progress' ? ['done'] : [];
    let found = false;
    for (const ns of nextStatuses) {
      const idx = todos.findIndex(t => t.status === ns);
      if (idx !== -1) { insertIndex = idx; found = true; break; }
    }
    if (!found) insertIndex = todos.length;
  }

  todos.splice(insertIndex, 0, dragged);
  saveTodos();
  render();
}

function deleteTodo(id) {
  todos = todos.filter(t => t.id !== id);
  saveTodos();
  render();
}

function clearDone() {
  todos = todos.filter(t => t.status !== 'done');
  saveTodos();
  render();
}

function render() {
  const statuses = ['idea', 'in-progress', 'done'];

  statuses.forEach(status => {
    const column = document.querySelector(`.column[data-status="${status}"]`);
    const list = column.querySelector('.card-list');
    const items = todos.filter(t => t.status === status);
    const countEl = column.querySelector('.count');

    if (items.length === 0) {
      list.innerHTML = '<li class="empty-state">No tasks</li>';
    } else {
      list.innerHTML = items.map(todo => `
        <li class="card" draggable="true" data-id="${todo.id}">
          <button class="status-dot status-${todo.status}"></button>
          <span class="card-text">${escapeHtml(todo.text)}</span>
          <input type="text" class="edit-input hidden" value="${escapeHtml(todo.text)}">
          <button class="delete-btn">&times;</button>
        </li>
      `).join('');
    }

    countEl.textContent = items.length;
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// --- Card forms ---

document.querySelectorAll('.card-form').forEach(form => {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = form.querySelector('input');
    const text = input.value.trim();
    if (text) {
      const column = form.closest('.column');
      addTodo(text, column.dataset.status);
      input.value = '';
    }
  });
});

// --- Board events (delegation) ---

const board = document.querySelector('.board');

board.addEventListener('dragstart', (e) => {
  const card = e.target.closest('.card');
  if (!card) return;
  e.dataTransfer.setData('text/plain', card.dataset.id);
  card.classList.add('dragging');
});

board.addEventListener('dragover', (e) => {
  e.preventDefault();
  const card = e.target.closest('.card');
  if (card && !card.classList.contains('dragging')) {
    card.classList.add('drag-over');
  }
});

board.addEventListener('dragleave', (e) => {
  const card = e.target.closest('.card');
  if (card) {
    card.classList.remove('drag-over');
  }
});

board.addEventListener('drop', (e) => {
  e.preventDefault();
  const draggedId = Number(e.dataTransfer.getData('text/plain'));
  if (!draggedId) return;

  const targetCard = e.target.closest('.card');
  const targetList = e.target.closest('.card-list');
  if (!targetList) return;

  const newStatus = targetList.closest('.column').dataset.status;

  if (targetCard) {
    moveTodo(draggedId, Number(targetCard.dataset.id), newStatus);
  } else {
    moveTodo(draggedId, null, newStatus);
  }
});

board.addEventListener('dragend', () => {
  document.querySelectorAll('.card').forEach(el => {
    el.classList.remove('dragging', 'drag-over');
  });
});

// --- Edit (dblclick) ---

board.addEventListener('dblclick', (e) => {
  const textEl = e.target.closest('.card-text');
  if (!textEl) return;
  const card = textEl.closest('.card');
  const input = card.querySelector('.edit-input');
  textEl.classList.add('hidden');
  input.classList.remove('hidden');
  input.value = textEl.textContent;
  input.focus();
  input.select();
});

// --- Edit (keydown) ---

board.addEventListener('keydown', (e) => {
  const input = e.target.closest('.edit-input');
  if (!input) return;
  const card = input.closest('.card');

  if (e.key === 'Enter') {
    const text = input.value.trim();
    if (text) {
      const id = Number(card.dataset.id);
      const todo = todos.find(t => t.id === id);
      if (todo) {
        todo.text = text;
        saveTodos();
        render();
      }
    }
  } else if (e.key === 'Escape') {
    const textEl = card.querySelector('.card-text');
    input.classList.add('hidden');
    textEl.classList.remove('hidden');
  }
});

board.addEventListener('blur', (e) => {
  const input = e.target.closest('.edit-input');
  if (!input) return;
  const card = input.closest('.card');
  const text = input.value.trim();
  if (text) {
    const id = Number(card.dataset.id);
    const todo = todos.find(t => t.id === id);
    if (todo) {
      todo.text = text;
      saveTodos();
      render();
    }
  }
}, true);

// --- Delete & cycle status ---

board.addEventListener('click', (e) => {
  const card = e.target.closest('.card');
  if (!card) return;
  const id = Number(card.dataset.id);

  if (e.target.classList.contains('delete-btn')) {
    if (!confirm('Delete this task?')) return;
    deleteTodo(id);
  } else if (e.target.classList.contains('status-dot')) {
    cycleStatus(id);
  }
});

// --- Clear done ---

document.getElementById('clear-done').addEventListener('click', () => {
  const doneCount = todos.filter(t => t.status === 'done').length;
  if (doneCount > 0 && confirm(`Clear ${doneCount} done item${doneCount !== 1 ? 's' : ''}?`)) {
    clearDone();
  }
});

render();
