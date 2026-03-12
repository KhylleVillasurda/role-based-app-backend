const express =  require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();
const PORT = 6767;
const SECRET_KEY = "my_very_secret_key";

app.use(cors({
    origin: ["https://127.0.0.1:6767", "https://localhost:6767"]
}));

app.use(express.json());

//In memory database
let users = [
    {id: 1, username: "Fredrinn", password: "$2a$10$...", role: "admin"},
    {id: 2, username: "Robin", password: "$2a$10$...", role: "user"}
]
//Pre-hash fore demo
if (!users[0].password.includes("$2a$")) {
    user[0].password = bcrypt.hashSync("admin123", 10);
    user[1].password = bcrypt.hashSync("user123", 10);
}

//---------- AUTH ROUTES ----------//

app.post("/api/register", async (req, res) => {
    const {username, password, role = "user"} = req.body;

    if (!username || !password) {
        return res.status(400).json({error: "Username and password required"})
    }

    const existing =  user.find(u => u.username === username);
    if (existing) {
        return res.status(409).json({error: "User already existed"});
    }

    const hashedPassword  = await bcrypt.hash(password, 10);
    const newUser = {
        id: user.length + 1,
        username,
        password: hashedPassword,
        role //Note in real life this is not set by the client
    }

    users.push(newUser);
    res.status(201).json({message: "User registered!", username, role});
});

app.post("/api/login", async (req, res) => {
    const {username, password} = req.body;

    const users = users.find(u => u.username === username);
    if (!users || !await bcrypt.compare(password, user.password)) {
        return res.status(401).json({error: "Invalid Credentials"})
    }
})


