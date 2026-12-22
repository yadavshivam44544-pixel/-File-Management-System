
const express = require("express");
const path = require("path");
const helmet = require("helmet");
const session = require("express-session");
const { rateLimit } = require("express-rate-limit");
const dotenv = require("dotenv");

// Database
const db = require("./config/database");

// Authentication Routes
const authRoutes = require("./routes/auth");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Trust proxy (only enable when deployed behind a trusted proxy)
// app.set("trust proxy", 1);

// Security Headers
app.use(helmet());

// Read JSON Data
app.use(express.json({ limit: "20kb" }));

// Read Form Data
app.use(express.urlencoded({ extended: false }));

// Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    standardHeaders: "draft-8",
    legacyHeaders: false
});

app.use(limiter);

// Session Configuration
app.use(session({
    name: "filehub.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 1000 * 60 * 60
    }
}));

// Authentication Routes
app.use("/api/auth", authRoutes);

// Frontend Files
app.use(express.static(path.join(__dirname, "public")));

// Home Route
app.get("/api/status", (req, res) => {
    res.json({
        success: true,
        message: "FileHub Server is running!",
        version: "4.0"
    });
});

// 404 API Route
app.use("/api", (req, res) => {
    res.status(404).json({
        success: false,
        message: "API route not found"
    });
});

// Error Handler
app.use((err, req, res, next) => {
    console.error("Server Error:", err.message);

    res.status(500).json({
        success: false,
        message: "Internal Server Error"
    });
});

// Start Server
app.listen(PORT, () => {
    console.log("--------------------------------");
    console.log("FileHub Version 4.0");
    console.log("Database: SQLite Connected");
    console.log(`Server: http://localhost:${PORT}`);
    console.log("--------------------------------");
});
