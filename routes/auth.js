
const express = require("express");
const bcrypt = require("bcrypt");
const db = require("../config/database");

const router = express.Router();

// CREATE SESSION
function createUserSession(req, res, userId, statusCode, message, user = null) {
    req.session.regenerate((error) => {
        if (error) {
            console.error("Session Error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Session creation failed"
            });
        }

        req.session.userId = userId;

        req.session.save((saveError) => {
            if (saveError) {
                console.error("Session Save Error:", saveError.message);

                return res.status(500).json({
                    success: false,
                    message: "Session save failed"
                });
            }

            const response = {
                success: true,
                message
            };

            if (user) {
                response.user = user;
            }

            res.status(statusCode).json(response);
        });
    });
}


// SIGNUP
router.post("/signup", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "All fields are required"
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must contain at least 8 characters"
            });
        }

        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        const existingUser = db.prepare(
            "SELECT id FROM users WHERE email = ?"
        ).get(cleanEmail);

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const result = db.prepare(`
            INSERT INTO users (name, email, password)
            VALUES (?, ?, ?)
        `).run(cleanName, cleanEmail, hashedPassword);

        const user = {
            id: Number(result.lastInsertRowid),
            name: cleanName,
            email: cleanEmail
        };

        createUserSession(
            req,
            res,
            user.id,
            201,
            "Account created successfully",
            user
        );

    } catch (error) {
        console.error("Signup Error:", error.message);

        if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// LOGIN
router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required"
            });
        }

        const cleanEmail = email.trim().toLowerCase();

        const user = db.prepare(
            "SELECT id, name, email, password FROM users WHERE email = ?"
        ).get(cleanEmail);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password"
            });
        }

        createUserSession(
            req,
            res,
            user.id,
            200,
            "Login successful",
            {
                id: user.id,
                name: user.name,
                email: user.email
            }
        );

    } catch (error) {
        console.error("Login Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// CHECK LOGIN STATUS
router.get("/me", (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({
            success: false,
            message: "Not logged in"
        });
    }

    try {
        const user = db.prepare(
            "SELECT id, name, email FROM users WHERE id = ?"
        ).get(req.session.userId);

        if (!user) {
            return res.status(401).json({
                success: false,
                message: "User not found"
            });
        }

        res.json({
            success: true,
            user
        });

    } catch (error) {
        console.error("Auth Check Error:", error.message);

        res.status(500).json({
            success: false,
            message: "Server error"
        });
    }
});


// LOGOUT
router.post("/logout", (req, res) => {
    req.session.destroy((error) => {
        if (error) {
            console.error("Logout Error:", error.message);

            return res.status(500).json({
                success: false,
                message: "Logout failed"
            });
        }

        res.clearCookie("filehub.sid", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax"
        });

        res.json({
            success: true,
            message: "Logout successful"
        });
    });
});


module.exports = router;
