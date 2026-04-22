const API_BASE = '/api';

const listEl = document.getElementById('list');
const dashboardOutput = document.getElementById('dashboardOutput');

function renderBooks(items) {
  listEl.innerHTML = '';
  if (!items.length) {
    listEl.innerHTML = '<p>No books found.</p>';
    return;
  }

  items.forEach((b) => {
    const div = document.createElement('div');
    div.className = 'item';
    div.innerHTML = `
      <h3>${b.title}</h3>
      <p><b>ID:</b> ${b.id}</p>
      <p><b>Author:</b> ${b.author}</p>
      <p><b>Genre:</b> ${b.genre}</p>
      <p><b>Year:</b> ${b.year}</p>
      <p><b>Available:</b> ${b.available ? 'Yes' : 'No'}</p>
      <p class="small"><b>Times Borrowed:</b> ${b.timesBorrowed}</p>
    `;
    listEl.appendChild(div);
  });
}

async function request(path, options) {
  const res = await fetch(`${API_BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || `Request failed: ${res.status}`);
  return data;
}

// Load all
document.getElementById('btnLoadAll').addEventListener('click', async () => {
  try {
    renderBooks(await request('/books'));
  } catch (e) {
    listEl.innerHTML = `<p>${e.message}</p>`;
  }
});

// Random
document.getElementById('btnRandom').addEventListener('click', async () => {
  try {
    renderBooks([await request('/random')]);
  } catch (e) {
    listEl.innerHTML = `<p>${e.message}</p>`;
  }
});

// Search
document.getElementById('btnSearch').addEventListener('click', async () => {
  const q = document.getElementById('searchInput').value.trim();
  try {
    renderBooks(await request(`/search?title=${encodeURIComponent(q)}`));
  } catch (e) {
    listEl.innerHTML = `<p>${e.message}</p>`;
  }
});

// Filter genre
document.getElementById('btnGenre').addEventListener('click', async () => {
  const g = document.getElementById('genreInput').value.trim();
  try {
    renderBooks(await request(`/books/genre/${encodeURIComponent(g)}`));
  } catch (e) {
    listEl.innerHTML = `<p>${e.message}</p>`;
  }
});

// Add book
document.getElementById('addForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const payload = Object.fromEntries(new FormData(ev.target).entries());
  payload.year = Number(payload.year);

  try {
    const created = await request('/books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    document.getElementById('addOutput').textContent = JSON.stringify(
      created,
      null,
      2
    );
    ev.target.reset();
    renderBooks(await request('/books'));
  } catch (e) {
    document.getElementById('addOutput').textContent = e.message;
  }
});

// Borrow book (create loan)
document.getElementById('borrowForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const payload = Object.fromEntries(new FormData(ev.target).entries());
  payload.memberId = Number(payload.memberId);
  payload.bookId = Number(payload.bookId);

  try {
    const created = await request('/loans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    document.getElementById('borrowOutput').textContent = JSON.stringify(
      created,
      null,
      2
    );
    ev.target.reset();
    renderBooks(await request('/books'));
  } catch (e) {
    document.getElementById('borrowOutput').textContent = e.message;
  }
});

// Return loan
document.getElementById('returnForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const loanId = Number(ev.target.elements.loanId.value);

  try {
    const updated = await request(`/loans/${loanId}/return`, { method: 'PUT' });
    document.getElementById('returnOutput').textContent = JSON.stringify(
      updated,
      null,
      2
    );
    ev.target.reset();
    renderBooks(await request('/books'));
  } catch (e) {
    document.getElementById('returnOutput').textContent = e.message;
  }
});

// Delete book
document.getElementById('deleteForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const id = Number(ev.target.elements.id.value);

  try {
    const result = await request(`/books/${id}`, { method: 'DELETE' });
    document.getElementById('deleteOutput').textContent = JSON.stringify(
      result,
      null,
      2
    );
    ev.target.reset();
    renderBooks(await request('/books'));
  } catch (e) {
    document.getElementById('deleteOutput').textContent = e.message;
  }
});

// Dashboard combines multiple endpoints
document.getElementById('btnDashboard').addEventListener('click', async () => {
  try {
    const [stats, top, loans] = await Promise.all([
      request('/stats'),
      request('/top-books?limit=5'),
      request('/loans'),
    ]);
    const activeLoans = loans.filter((l) => !l.returnedAt);
    dashboardOutput.textContent = JSON.stringify(
      { stats, topBooks: top, activeLoans },
      null,
      2
    );
  } catch (e) {
    dashboardOutput.textContent = e.message;
  }
});
