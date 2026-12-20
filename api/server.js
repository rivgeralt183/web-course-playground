const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = express();
app.use(cors());
app.use(express.json());

const users = [];
const events = [];
let nextUserId = 1;
let nextEventId = 1;

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) return res.status(401).json({ error: "Please log in" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

app.post("/api/auth/register", async (req, res) => {
  const { name, email, password } = req.body || {};
  if (!name || !email || !password || password.length < 8) {
    return res.status(400).json({ error: "Name, email, password (8+)" });
  }
  if (users.some((u) => u.email === email)) {
    return res.status(400).json({ error: "Email already used" });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  const user = { id: nextUserId++, name, email, passwordHash };
  users.push(user);
  res.status(201).json({ id: user.id, name: user.name });
});

app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Missing data" });
  }
  const user = users.find((u) => u.email === email);
  const ok = user && (await bcrypt.compare(password, user.passwordHash));
  if (!ok) {
    return res.status(401).json({ error: "Wrong email or password" });
  }
  const token = jwt.sign(
    { userId: user.id, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: "2h" }
  );
  res.json({ token, name: user.name });
});

app.get("/api/events", (_req, res) => {
  res.json(events);
});

app.get("/api/events/:id", (req, res) => {
  const event = events.find((e) => e.id === Number(req.params.id));
  if (!event) return res.status(404).json({ error: "Not found" });
  res.json(event);
});

app.post("/api/events", requireAuth, (req, res) => {
  const { title, date } = req.body || {};
  if (!title || !date) {
    return res.status(400).json({ error: "Title and date required" });
  }
  const event = {
    id: nextEventId++,
    title: String(title),
    date,
    organizerId: req.user.userId
  };
  events.push(event);
  res.status(201).json(event);
});

app.put("/api/events/:id", requireAuth, (req, res) => {
  const event = events.find((e) => e.id === Number(req.params.id));
  if (!event) return res.status(404).json({ error: "Not found" });
  if (event.organizerId !== req.user.userId) {
    return res.status(403).json({ error: "Not your event" });
  }
  if (req.body?.title) event.title = String(req.body.title);
  if (req.body?.date) event.date = req.body.date;
  res.json(event);
});

app.delete("/api/events/:id", requireAuth, (req, res) => {
  const idx = events.findIndex((e) => e.id === Number(req.params.id));
  if (idx === -1) return res.status(404).json({ error: "Not found" });
  if (events[idx].organizerId !== req.user.userId) {
    return res.status(403).json({ error: "Not your event" });
  }
  const [deleted] = events.splice(idx, 1);
  res.json(deleted);
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log("API running on http://localhost:" + port);

