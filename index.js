const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// serve frontend
const PUBLIC_DIR = path.join(process.cwd(), "public");
app.use(express.static(PUBLIC_DIR));

// ------------------ DATA ------------------
let books = [
  { id: 1, title: "Clean Code", author: "Robert C. Martin", genre: "Programming", year: 2008, available: true, timesBorrowed: 7 },
  { id: 2, title: "Atomic Habits", author: "James Clear", genre: "Self-Help", year: 2018, available: true, timesBorrowed: 11 },
  { id: 3, title: "The Hobbit", author: "J.R.R. Tolkien", genre: "Fantasy", year: 1937, available: true, timesBorrowed: 12 }
];

let members = [
  { id: 1, name: "Alex Rivera" },
  { id: 2, name: "Bianca Santos" },
  { id: 3, name: "Carlo Dela Cruz" }
];

let loans = []; // {id, memberId, bookId, borrowedAt, returnedAt}

const nextId = (arr) => (arr.length ? Math.max(...arr.map(x => x.id)) + 1 : 1);

function normalizeBook(body) {
  return {
    title: body.title,
    author: body.author,
    genre: body.genre,
    year: body.year !== undefined ? Number(body.year) : undefined
  };
}

function isValidBookPayload(p, partial = false) {
  const { title, author, genre, year } = p;

  if (!partial) {
    if (!title || !author || !genre || year === undefined) return false;
  }

  if (title !== undefined && (typeof title !== "string" || title.trim().length < 1)) return false;
  if (author !== undefined && (typeof author !== "string" || author.trim().length < 1)) return false;
  if (genre !== undefined && (typeof genre !== "string" || genre.trim().length < 1)) return false;

  if (year !== undefined && (!Number.isInteger(year) || year < 1400 || year > 2100)) return false;

  return true;
}

// ------------------ API ------------------
app.get("/api/health", (req, res) => res.status(200).json({ status: "ok" }));

app.get("/api/books", (req, res) => res.status(200).json(books));

// IMPORTANT: put genre route before :id
app.get("/api/books/genre/:genre", (req, res) => {
  const genre = String(req.params.genre).toLowerCase();
  res.status(200).json(books.filter(b => b.genre.toLowerCase() === genre));
});

app.get("/api/search", (req, res) => {
  const title = (req.query.title || "").toString().trim().toLowerCase();
  if (!title) return res.status(400).json({ message: "Bad Request: title query is required" });
  res.status(200).json(books.filter(b => b.title.toLowerCase().includes(title)));
});

app.get("/api/books/:id", (req, res) => {
  const id = Number(req.params.id);
  const book = books.find(b => b.id === id);
  if (!book) return res.status(404).json({ message: "Book not found" });
  res.status(200).json(book);
});

app.post("/api/books", (req, res) => {
  const payload = normalizeBook(req.body);
  if (!isValidBookPayload(payload, false)) {
    return res.status(400).json({ message: "Bad Request: invalid book payload" });
  }

  const newBook = { id: nextId(books), ...payload, available: true, timesBorrowed: 0 };
  books.push(newBook);
  res.status(201).json(newBook);
});

app.delete("/api/books/:id", (req, res) => {
  const id = Number(req.params.id);

  const activeLoan = loans.some(l => l.bookId === id && !l.returnedAt);
  if (activeLoan) return res.status(400).json({ message: "Bad Request: cannot delete a borrowed book" });

  const idx = books.findIndex(b => b.id === id);
  if (idx === -1) return res.status(404).json({ message: "Book not found" });

  const deleted = books.splice(idx, 1)[0];
  res.status(200).json({ message: "Deleted", deleted });
});

app.get("/api/members", (req, res) => res.status(200).json(members));

app.get("/api/loans", (req, res) => {
  const expanded = loans.map(l => ({
    ...l,
    member: members.find(m => m.id === l.memberId) || null,
    book: books.find(b => b.id === l.bookId) || null
  }));
  res.status(200).json(expanded);
});

app.post("/api/loans", (req, res) => {
  const memberId = Number(req.body.memberId);
  const bookId = Number(req.body.bookId);

  if (!Number.isInteger(memberId) || !Number.isInteger(bookId)) {
    return res.status(400).json({ message: "Bad Request: memberId and bookId must be integers" });
  }

  const member = members.find(m => m.id === memberId);
  if (!member) return res.status(404).json({ message: "Member not found" });

  const book = books.find(b => b.id === bookId);
  if (!book) return res.status(404).json({ message: "Book not found" });

  if (!book.available) return res.status(400).json({ message: "Bad Request: book is not available" });

  const loan = { id: nextId(loans), memberId, bookId, borrowedAt: new Date().toISOString().slice(0, 10), returnedAt: null };
  loans.push(loan);

  book.available = false;
  book.timesBorrowed += 1;

  res.status(201).json(loan);
});

app.put("/api/loans/:id/return", (req, res) => {
  const id = Number(req.params.id);
  const idx = loans.findIndex(l => l.id === id);
  if (idx === -1) return res.status(404).json({ message: "Loan not found" });

  if (loans[idx].returnedAt) return res.status(400).json({ message: "Bad Request: loan already returned" });

  loans[idx].returnedAt = new Date().toISOString().slice(0, 10);

  const book = books.find(b => b.id === loans[idx].bookId);
  if (book) book.available = true;

  res.status(200).json(loans[idx]);
});

app.get("/", (req, res) => res.sendFile(path.join(PUBLIC_DIR, "index.html")));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));