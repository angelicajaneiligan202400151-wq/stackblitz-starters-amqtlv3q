window.addEventListener("DOMContentLoaded", () => {
  const API_BASE = "/api";

  const $ = (id) => document.getElementById(id);
  const bind = (id, event, handler) => {
    const el = $(id);
    if (!el) {
      console.error(`Missing element: #${id} (check your index.html IDs)`);
      return;
    }
    el.addEventListener(event, handler);
  };

  const listEl = $("list");
  const dashboardOutput = $("dashboardOutput");

  if (!listEl || !dashboardOutput) {
    console.error("Missing #list or #dashboardOutput in index.html");
    return;
  }

  function renderBooks(items) {
    listEl.innerHTML = "";
    if (!items.length) {
      listEl.innerHTML = "<p>No books found.</p>";
      return;
    }

    items.forEach((b) => {
      const div = document.createElement("div");
      div.className = "item";
      div.innerHTML = `
        <h3>${b.title}</h3>
        <p><b>ID:</b> ${b.id}</p>
        <p><b>Author:</b> ${b.author}</p>
        <p><b>Genre:</b> ${b.genre}</p>
        <p><b>Year:</b> ${b.year}</p>
        <p><b>Available:</b> ${b.available ? "Yes" : "No"}</p>
        <p><b>Times Borrowed:</b> ${b.timesBorrowed}</p>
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

  bind("btnLoadAll", "click", async () => {
    try { renderBooks(await request("/books")); }
    catch (e) { listEl.innerHTML = `<p>${e.message}</p>`; }
  });

  bind("btnRandom", "click", async () => {
    try { renderBooks([await request("/random")]); }
    catch (e) { listEl.innerHTML = `<p>${e.message}</p>`; }
  });

  bind("btnSearch", "click", async () => {
    const q = $("searchInput")?.value?.trim() || "";
    try { renderBooks(await request(`/search?title=${encodeURIComponent(q)}`)); }
    catch (e) { listEl.innerHTML = `<p>${e.message}</p>`; }
  });

  bind("btnGenre", "click", async () => {
    const g = $("genreInput")?.value?.trim() || "";
    try { renderBooks(await request(`/books/genre/${encodeURIComponent(g)}`)); }
    catch (e) { listEl.innerHTML = `<p>${e.message}</p>`; }
  });

  bind("addForm", "submit", async (ev) => {
    ev.preventDefault();
    const payload = Object.fromEntries(new FormData(ev.target).entries());
    payload.year = parseInt(payload.year, 10);

    try {
      const created = await request("/books", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      $("addOutput").textContent = JSON.stringify(created, null, 2);
      ev.target.reset();
      renderBooks(await request("/books"));
    } catch (e) {
      $("addOutput").textContent = e.message;
    }
  });

  bind("borrowForm", "submit", async (ev) => {
    ev.preventDefault();
    const payload = Object.fromEntries(new FormData(ev.target).entries());
    payload.memberId = Number(payload.memberId);
    payload.bookId = Number(payload.bookId);

    try {
      const created = await request("/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      $("borrowOutput").textContent = JSON.stringify(created, null, 2);
      ev.target.reset();
      renderBooks(await request("/books"));
    } catch (e) {
      $("borrowOutput").textContent = e.message;
    }
  });

  bind("returnForm", "submit", async (ev) => {
    ev.preventDefault();
    const loanId = Number(ev.target.elements.loanId.value);

    try {
      const updated = await request(`/loans/${loanId}/return`, { method: "PUT" });
      $("returnOutput").textContent = JSON.stringify(updated, null, 2);
      ev.target.reset();
      renderBooks(await request("/books"));
    } catch (e) {
      $("returnOutput").textContent = e.message;
    }
  });

  bind("deleteForm", "submit", async (ev) => {
    ev.preventDefault();
    const id = Number(ev.target.elements.id.value);

    try {
      const result = await request(`/books/${id}`, { method: "DELETE" });
      $("deleteOutput").textContent = JSON.stringify(result, null, 2);
      ev.target.reset();
      renderBooks(await request("/books"));
    } catch (e) {
      $("deleteOutput").textContent = e.message;
    }
  });

  bind("btnDashboard", "click", async () => {
    try {
      const [stats, top, loans] = await Promise.all([
        request("/stats"),
        request("/top-books?limit=5"),
        request("/loans"),
      ]);
      const activeLoans = loans.filter((l) => !l.returnedAt);
      dashboardOutput.textContent = JSON.stringify({ stats, topBooks: top, activeLoans }, null, 2);
    } catch (e) {
      dashboardOutput.textContent = e.message;
    }
  });
});