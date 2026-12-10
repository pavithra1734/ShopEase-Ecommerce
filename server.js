
require("dotenv").config();

const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || "shopease-development-secret";

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// MongoDB User Schema
const User = mongoose.model("User", new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
}));

// MongoDB Order Schema
const Order = mongoose.model("Order", new mongoose.Schema({
    customer: { type: String, required: true },
    items: { type: Array, required: true },
    total: Number,
    createdAt: { type: Date, default: Date.now }
}));

// Products
const products = [
    { id: 1, name: "Classic Sneakers", category: "Footwear", price: 1499, emoji: "👟", description: "Comfortable everyday sneakers." },
    { id: 2, name: "Everyday Backpack", category: "Accessories", price: 999, emoji: "🎒", description: "A lightweight backpack." },
    { id: 3, name: "Wireless Headphones", category: "Electronics", price: 1999, emoji: "🎧", description: "Enjoy your favourite music." },
    { id: 4, name: "Smart Watch", category: "Electronics", price: 2499, emoji: "⌚", description: "A stylish smart watch." },
    { id: 5, name: "Classic Sunglasses", category: "Accessories", price: 699, emoji: "🕶️", description: "Stylish everyday sunglasses." },
    { id: 6, name: "Water Bottle", category: "Lifestyle", price: 399, emoji: "🧴", description: "Reusable water bottle." }
];

// Get products
app.get("/api/products", (req, res) => {
    res.json(products);
});

// Register User
app.post("/api/register", async (req, res) => {
    try {
        const { name, email, password } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Please fill in all fields."
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                message: "Password must contain at least 8 characters."
            });
        }

        const normalizedEmail = email.trim().toLowerCase();

        const existingUser = await User.findOne({
            email: normalizedEmail
        });

        if (existingUser) {
            return res.status(409).json({
                message: "Email already registered. Please login."
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const newUser = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: hashedPassword
        });

        console.log("USER SAVED SUCCESSFULLY:", newUser.email);
        console.log("TOTAL USERS:", await User.countDocuments());

        res.status(201).json({
            message: "Account created successfully! Please login."
        });

    } catch (error) {
        console.log("REGISTRATION ERROR:", error);

        res.status(500).json({
            message: "Registration failed. " + error.message
        });
    }
});

// Login User
app.post("/api/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({
            email: (email || "").trim().toLowerCase()
        });

        if (!user || !(await bcrypt.compare(password || "", user.password))) {
            return res.status(401).json({
                message: "Invalid email or password."
            });
        }

        const token = jwt.sign(
            { id: user._id.toString(), email: user.email },
            JWT_SECRET,
            { expiresIn: "1h" }
        );

        console.log("LOGIN SUCCESSFUL:", user.email);

        res.json({
            message: "Login successful!",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email
            }
        });

    } catch (error) {
        console.log("LOGIN ERROR:", error);

        res.status(500).json({
            message: "Login failed."
        });
    }
});

// User Profile
app.get("/api/profile", async (req, res) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                message: "Please login first."
            });
        }

        const decoded = jwt.verify(
            authHeader.split(" ")[1],
            JWT_SECRET
        );

        const user = await User.findById(decoded.id).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found."
            });
        }

        res.json({
            id: user._id,
            name: user.name,
            email: user.email
        });

    } catch (error) {
        res.status(401).json({
            message: "Invalid or expired token."
        });
    }
});

// Place Order
app.post("/api/orders", async (req, res) => {
    try {
        const { customer, items, total } = req.body;

        if (!customer || !customer.trim() ||
            !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                message: "Please enter your name and add products."
            });
        }

        const order = await Order.create({
            customer: customer.trim(),
            items,
            total: Number(total) || 0
        });

        console.log("ORDER SAVED:", order._id);
        console.log("TOTAL ORDERS:", await Order.countDocuments());

        res.status(201).json({
            message: "Order placed successfully!",
            orderId: order._id
        });

    } catch (error) {
        console.log("ORDER ERROR:", error);

        res.status(500).json({
            message: "Order failed."
        });
    }
});

// Get Orders
app.get("/api/orders", async (req, res) => {
    try {
        const orders = await Order.find().sort({
            createdAt: -1
        });

        res.json(orders);

    } catch (error) {
        console.log("GET ORDERS ERROR:", error);

        res.status(500).json({
            message: "Could not get orders."
        });
    }
});

// Homepage
app.use((req, res) => {
    res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Connect MongoDB and Start Server
async function startServer() {
    try {
        if (!process.env.MONGO_URI) {
            throw new Error("MONGO_URI is missing from .env file.");
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("MongoDB connected successfully!");
        console.log("Database:", mongoose.connection.name);

        app.listen(PORT, () => {
            console.log(`ShopEase running at http://localhost:${PORT}`);
        });

    } catch (error) {
        console.log("SERVER START ERROR:", error.message);
        process.exit(1);
    }
}

startServer();
