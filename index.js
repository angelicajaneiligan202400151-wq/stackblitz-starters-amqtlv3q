const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Serve frontend
const PUBLIC_DIR = path.join(process.cwd(), 'public');
app.use(express.static(PUBLIC_DIR));

// ------------------ Dataset (JSON, multiple records) ------------------
let books = [
  {
    id: 1,
    title: 'Clean Code',
    author: 'Robert C. Martin',
    genre: 'Programming',
    year: 2008,
    available: true,
    timesBorrowed: 7,
  },
  {
    id: 2,
    title: 'The Pragmatic Programmer',
    author: 'Andrew Hunt',
    genre: 'Programming',
    year: 1999,
    available: true,
    timesBorrowed: 9,
  },
  {
    id: 3,
    title: 'Eloquent JavaScript',
    author: 'Marijn Haverbeke',
    genre: 'Programming',
    year: 2018,
    available: true,
    timesBorrowed: 5,
  },
  {
    id: 4,
    title: 'Atomic Habits',
    author: 'James Clear',
    genre: 'Self-Help',
    year: 2018,
    available: true,
    timesBorrowed: 11,
  },
  {
    id: 5,
    title: 'Deep Work',
    author: 'Cal Newport',
    genre: 'Self-Help',
    year: 2016,
    available: true,
    timesBorrowed: 6,
  },
  {
    id: 6,
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    genre: 'History',
    year: 2011,
    available: true,
    timesBorrowed: 8,
  },
  {
    id: 7,
    title: '1984',
    author: 'George Orwell',
    genre: 'Fiction',
    year: 1949,
    available: true,
    timesBorrowed: 10,
  },
  {
    id: 8,
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    genre: 'Fiction',
    year: 1960,
    available: true,
    timesBorrowed: 7,
  },
  {
    id: 9,
    title: 'The Hobbit',
    author: 'J.R.R. Tolkien',
    genre: 'Fantasy',
    year: 1937,
    available: true,
    timesBorrowed: 12,
  },
  {
    id: 10,
    title: "Harry Potter and the Sorcerer's Stone",
    author: 'J.K. Rowling',
    genre: 'Fantasy',
    year: 1997,
    available: true,
    timesBorrowed: 15,
  },
  {
    id: 11,
    title: 'The Alchemist',
    author: 'Paulo Coelho',
    genre: 'Fiction',
    year: 1988,
    available: true,
    timesBorrowed: 13,
  },
  {
    id: 12,
    title: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman',
    genre: 'Psychology',
    year: 2011,
    available: true,
    timesBorrowed: 4,
  },
  {
    id: 13,
    title: 'A Brief History of Time',
    author: 'Stephen Hawking',
    genre: 'Science',
    year: 1988,
    available: true,
    timesBorrowed: 6,
  },
  {
    id: 14,
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    genre: 'Design',
    year: 2013,
    available: true,
    timesBorrowed: 5,
  },
  {
    id: 15,
    title: 'The Lean Startup',
    author: 'Eric Ries',
    genre: 'Business',
    year: 2011,
    available: true,
    timesBorrowed: 7,
  },
];

let members = [
  { id: 1, name: 'Alex Rivera' },
  { id: 2, name: 'Bianca Santos' },
  { id: 3, name: 'Carlo Dela Cruz' },
  { id: 4, name: 'Diana Lim' },
  { id: 5, name: 'Ethan Reyes' },
];

// loans reference memberId + bookId
let loans = [
  { id: 1, memberId: 2, bookId: 9, borrowedAt: '2026-04-18', returnedAt: null },
  { id: 2, memberId: 1, bookId: 4, borrowedAt: '2026-04-19', returnedAt: null },
];

// mark borrowed books as unavailable
for (const l of loans) {
  if (!l.returnedAt) {
    const b = books.find((x) => x.id === l.bookId);
    if (b) b.available = false;
  }
}

const nextId = (arr) =>
  arr.length ? Math.max(...arr.map((x) => x.id)) + 1 : 1;

// ------------------ Helpers ------------------
function normalizeBook(body) {
  return {
    title: body.title,
    author: body.author,
    genre: body.genre,
    year: body.year !== undefined ? Number(body.year) : undefined,
    available:
      body.available !== undefined ? Boolean(body.available) : undefined,
  };
}

function isValidBookPayload(payload, partial = false) {
  const { title, author, genre, year, available } = payload;

  if (!partial) {
    if (!title || !author || !genre || year === undefined) return false;
  }

  if (
    title !== undefined &&
    (typeof title !== 'string' || title.trim().length < 1)
  )
    return false;
  if (
    author !== undefined &&
    (typeof author !== 'string' || author.trim().length < 1)
  )
    return false;
  if (
    genre !== undefined &&
    (typeof genre !== 'string' || genre.trim().length < 1)
  )
    return false;

  if (
    year !== undefined &&
    (!Number.isInteger(year) || year < 1400 || year > 2100)
  )
    return false;
  if (available !== undefined && typeof available !== 'boolean') return false;

  return true;
}

// ------------------ API (14 endpoints; meets 10+ requirement) ------------------

// 1) GET /api/health
app.get('/api/health', (req, res) => res.status(200).json({ status: 'ok' }));

// 2) GET /api/books
app.get('/api/books', (req, res) => res.status(200).json(books));

// 3) GET /api/books/genre/:genre  (must be before /api/books/:id)
app.get('/api/books/genre/:genre', (req, res) => {
  const genre = String(req.params.genre).toLowerCase();
  const filtered = books.filter((b) => b.genre.toLowerCase() === genre);
  res.status(200).json(filtered);
});

// 4) GET /api/search?title=...
app.get('/api/search', (req, res) => {
  const title = (req.query.title || '').toString().trim().toLowerCase();
  if (!title)
    return res
      .status(400)
      .json({ message: 'Bad Request: title query is required' });

  const results = books.filter((b) => b.title.toLowerCase().includes(title));
  res.status(200).json(results);
});

// 5) GET /api/books/:id
app.get('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const book = books.find((b) => b.id === id);
  if (!book) return res.status(404).json({ message: 'Book not found' });
  res.status(200).json(book);
});

// 6) POST /api/books
app.post('/api/books', (req, res) => {
  const payload = normalizeBook(req.body);

  if (!isValidBookPayload(payload, false)) {
    return res
      .status(400)
      .json({ message: 'Bad Request: invalid book payload' });
  }

  const newBook = {
    id: nextId(books),
    ...payload,
    available: true,
    timesBorrowed: 0,
  };

  books.push(newBook);
  res.status(201).json(newBook);
});

// 7) PUT /api/books/:id (partial updates allowed)
app.put('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const idx = books.findIndex((b) => b.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Book not found' });

  const updates = normalizeBook(req.body);
  Object.keys(updates).forEach(
    (k) => updates[k] === undefined && delete updates[k]
  );

  if (!isValidBookPayload(updates, true)) {
    return res.status(400).json({ message: 'Bad Request: invalid updates' });
  }

  books[idx] = { ...books[idx], ...updates };
  res.status(200).json(books[idx]);
});

// 8) DELETE /api/books/:id
app.delete('/api/books/:id', (req, res) => {
  const id = Number(req.params.id);
  const idx = books.findIndex((b) => b.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Book not found' });

  // prevent deleting if currently on loan
  const activeLoan = loans.some((l) => l.bookId === id && !l.returnedAt);
  if (activeLoan)
    return res
      .status(400)
      .json({ message: 'Bad Request: cannot delete a borrowed book' });

  const deleted = books.splice(idx, 1)[0];
  res.status(200).json({ message: 'Deleted', deleted });
});

// 9) GET /api/random
app.get('/api/random', (req, res) => {
  if (!books.length)
    return res.status(404).json({ message: 'No books available' });
  res.status(200).json(books[Math.floor(Math.random() * books.length)]);
});

// 10) GET /api/top-books?limit=5
app.get('/api/top-books', (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 5;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    return res
      .status(400)
      .json({ message: 'Bad Request: limit must be an integer 1-50' });
  }

  const top = [...books]
    .sort((a, b) => b.timesBorrowed - a.timesBorrowed)
    .slice(0, limit);
  res.status(200).json(top);
});

// 11) GET /api/stats
app.get('/api/stats', (req, res) => {
  const count = books.length;
  const availableCount = books.filter((b) => b.available).length;
  const borrowedCount = count - availableCount;

  const byGenre = books.reduce((acc, b) => {
    acc[b.genre] = (acc[b.genre] || 0) + 1;
    return acc;
  }, {});

  const activeLoans = loans.filter((l) => !l.returnedAt).length;

  res
    .status(200)
    .json({ count, availableCount, borrowedCount, activeLoans, byGenre });
});

// 12) GET /api/members
app.get('/api/members', (req, res) => res.status(200).json(members));

// 13) GET /api/loans
app.get('/api/loans', (req, res) => {
  // include expanded info
  const expanded = loans.map((l) => {
    const member = members.find((m) => m.id === l.memberId) || null;
    const book = books.find((b) => b.id === l.bookId) || null;
    return { ...l, member, book };
  });
  res.status(200).json(expanded);
});

// 14) POST /api/loans (borrow a book)
app.post('/api/loans', (req, res) => {
  const memberId = Number(req.body.memberId);
  const bookId = Number(req.body.bookId);

  if (!Number.isInteger(memberId) || !Number.isInteger(bookId)) {
    return res
      .status(400)
      .json({ message: 'Bad Request: memberId and bookId must be integers' });
  }

  const member = members.find((m) => m.id === memberId);
  if (!member) return res.status(404).json({ message: 'Member not found' });

  const book = books.find((b) => b.id === bookId);
  if (!book) return res.status(404).json({ message: 'Book not found' });

  if (!book.available)
    return res
      .status(400)
      .json({ message: 'Bad Request: book is not available' });

  const newLoan = {
    id: nextId(loans),
    memberId,
    bookId,
    borrowedAt: new Date().toISOString().slice(0, 10),
    returnedAt: null,
  };

  loans.push(newLoan);
  book.available = false;
  book.timesBorrowed += 1;

  res.status(201).json(newLoan);
});

// 15) PUT /api/loans/:id/return (return a book)
app.put('/api/loans/:id/return', (req, res) => {
  const id = Number(req.params.id);
  const idx = loans.findIndex((l) => l.id === id);
  if (idx === -1) return res.status(404).json({ message: 'Loan not found' });

  if (loans[idx].returnedAt) {
    return res
      .status(400)
      .json({ message: 'Bad Request: loan already returned' });
  }

  loans[idx].returnedAt = new Date().toISOString().slice(0, 10);

  const book = books.find((b) => b.id === loans[idx].bookId);
  if (book) book.available = true;

  res.status(200).json(loans[idx]);
});

// Frontend route
app.get('/', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

// 500 handler
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
