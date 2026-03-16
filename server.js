const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
const PORT = 6767;
const SECRET_KEY = "my_very_secret_key";

app.use(
  cors({
    origin: ["https://127.0.0.1:6767", "https://localhost:6767"],
  }),
);

//Middleware to parse JSON
app.use(express.json());

//In memory database
let users = [
  { id: 1, username: "Fredrinn", password: "$2a$10$...", role: "admin" },
  { id: 2, username: "Robin", password: "$2a$10$...", role: "user" },
];
//Pre-hash fore demo
if (!users[0].password.includes("$2a$")) {
  users[0].password = bcrypt.hashSync("admin123", 10);
  users[1].password = bcrypt.hashSync("user123", 10);
}

//---------- AUTH ROUTES ----------//

app.post("/api/register", async (req, res) => {
  const { username, password, role = "user" } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: "Username and password required" });
  }

  const existing = users.find((u) => u.username === username);
  if (existing) {
    return res.status(409).json({ error: "User already existed" });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const newUser = {
    id: users.length + 1,
    username,
    password: hashedPassword,
    role, //Note in real life this is not set by the client
  };

  users.push(newUser);
  res.status(201).json({ message: "User registered!", username, role });
});

app.post("/api/login", async (req, res) => {
  const { username, password } = req.body;

  const user = users.find((u) => u.username === username);
  if (!users || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid Credentials" });
  }

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    SECRET_KEY,
    { expiresIn: "1h" },
  );
  res.json({ token, user: { username: user.username, role: user.role } });
});

app.get("/api/profile", authenticationToken, (req, res) => {
  res.json({ user: req.user });
});

app.get(
  "/api/dashboard",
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
  console.log(`Backend Server is running on https://localhost:${PORT}`);
});

/*
Dummy Accounts:
 Admin Account:
    username=Fredrinn
    password=admin123
 User Account:
    username=Robin
    password=user123
*/
