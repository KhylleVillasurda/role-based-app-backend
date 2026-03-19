const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const path = require("path"); // merged from old index.js

const app = express();
const PORT = 6767;
const SECRET_KEY = "my_very_secret_key";

// CORS middleware FIRST - must come before routes and static files
app.use(
  cors({
    origin: [
      "http://127.0.0.1:6767",
      "http://localhost:6767",
      "http://127.0.0.1",
      "http://localhost",
    ],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  }),
);

// Middleware to parse JSON
app.use(express.json());

// Serve frontend static files (merged from old index.js)
// index.html, style.css, and script.js live in the same folder as server.js
app.use(express.static(__dirname));

// Serve index.html at root (merged from old index.js)
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

//In memory-database
let users = [
  { id: 1, email: "fredrinn@admin.com", password: "", role: "admin" },
  { id: 2, email: "robin@user.com", password: "", role: "user" },
];
//Pre-hased for demo
if (!users[0].password.includes("$2a$")) {
  users[0].password = bcrypt.hashSync("admin123", 10);
  users[1].password = bcrypt.hashSync("user123", 10);
}

//---------- AUTH ROUTES ----------//

app.post("/api/register", async (req, res) => {
  const { email, password, role = "user" } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password required" });
  }
  const existing = users.find((u) => u.email === email);
  if (existing) {
    return res.status(409).json({ error: "User already exists" });
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = {
    id: users.length + 1,
    email,
    password: hashedPassword,
    role,
  };
  users.push(newUser);
  res.status(201).json({ message: "User registered!", email, role });
});

app.post("/api/login", async (req, res) => {
  const { email, password } = req.body;

  const user = users.find((u) => u.email === email);
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid Credentials" });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    SECRET_KEY,
    { expiresIn: "1h" },
  );

  res.json({ token, user: { email: user.email, role: user.role } });
});

app.get("/api/profile", authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

app.get(
  "/api/admin/dashboard",
  authenticateToken,
  authorizeRoles("admin"),
  (req, res) => {
    res.json({
      message: "Welcome to the admin dashboard!",
      data: "Secret Admin Info",
    });
  },
);

app.get("/api/content/guest", (req, res) => {
  res.json({ message: "Public content for all visitors" });
});

//---------- MIDDLEWARE ----------//

function authenticateToken(req, res, next) {
  const authHead = req.headers["authorization"];
  const token = authHead && authHead.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Access Token Required" });
  }

  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) return res.status(403).json({ error: "Invalid or Expired Token" });
    req.user = decoded;
    next();
  });
}

function authorizeRoles(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      return res
        .status(403)
        .json({ error: "Access denied: Insufficient permissions" });
    }
    next();
  };
}

app.listen(PORT, () => {
  console.log(`Backend Server is running on http://localhost:${PORT}`);
  console.log(`Try logging in with:`);
  console.log(`  Admin: email=fredrinn@admin.com, password=admin123`);
  console.log(`  User:  email=robin@user.com,     password=user123`);
});
