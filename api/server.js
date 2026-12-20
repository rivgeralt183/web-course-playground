import express from "express";
import cors from "cors";
import crypto from "crypto";

const app = express();
const PORT = process.env.PORT || 3000;
const AUTH_SECRET = process.env.AUTH_SECRET || "dev-secret-change-in-prod";

app.use(cors({ origin: "http://localhost:5174", credentials: true }));
app.use(express.json({ limit: "100kb" }));

const users = [
  { id: 1, email: "admin@campus.edu", password: "123", role: "admin" },
  { id: 2, email: "user@campus.edu", password: "123", role: "member" },
];

const events = [
  { id: 1, title: "MIS457 Lab", ownerId: 2, kvkkAccepted: true },
];

function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(data).digest("base64url");
  if (sig !== expected) return null;
  const payload = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  if (payload.exp && Date.now() > payload.exp) return null;
  return payload;
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  const user = verifyToken(token);
  if (!user) return res.status(401).json({ error: "Kimlik dogrulamasi gerekli (401)" });
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Bu islem icin yetkiniz yok (403)" });
    }
    next();
  };
}

app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body || {};
  const found = users.find((u) => u.email === email && u.password === password);
  if (!found) return res.status(401).json({ error: "Gecersiz kimlik bilgileri" });
  const token = signToken({
    sub: found.id,
    email: found.email,
    role: found.role,
    exp: Date.now() + 1000 * 60 * 60 * 4,
  });
  res.json({ token, user: { id: found.id, email: found.email, role: found.role } });
});

app.get("/api/events", (_req, res) => res.json(events));

app.post("/api/events", requireAuth, (req, res) => {
  const { title, kvkkAccepted } = req.body || {};
  if (!kvkkAccepted) return res.status(400).json({ error: "KVKK aydinlatma onayi zorunlu" });
  if (!title || typeof title !== "string" || title.trim().length < 2) {
    return res.status(400).json({ error: "Gecerli bir baslik girin" });
  }
  const created = {
    id: events.length + 1,
    title: title.trim().slice(0, 120),
    ownerId: req.user.sub,
    kvkkAccepted: true,
  };
  events.push(created);
  res.status(201).json(created);
});

app.delete("/api/events/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const idx = events.findIndex((e) => e.id === id);
  if (idx === -1) return res.status(404).json({ error: "Kayit bulunamadi" });
  const item = events[idx];
  if (item.ownerId !== req.user.sub && req.user.role !== "admin") {
    return res.status(403).json({ error: "Sadece sahip veya admin silebilir (403)" });
  }
  events.splice(idx, 1);
  res.json({ deleted: id });
});

app.get("/api/admin/audit", requireAuth, requireRole("admin"), (_req, res) => {
  res.json({ totalEvents: events.length, status: "ok" });
});

app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
