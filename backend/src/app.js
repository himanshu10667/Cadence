
import path from "node:path";
import express from "express";
import { createServer } from "node:http";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import cors from "cors";

import userRoutes from "./routes/users.routes.js";
import { connectToSocket } from "./controllers/socketManager.js";

// Resolve the project directories
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from the project root
dotenv.config({ path: path.join(__dirname, "../../.env") });

// Initialize Express and HTTP server
const app = express();
const server = createServer(app);

const PORT = Number(process.env.PORT) || 8080;

// Middleware
app.use(cors());
app.use(express.json({ limit: "40kb" }));
app.use(express.urlencoded({ limit: "40kb", extended: true }));

// API routes
app.use("/api/v1/users", userRoutes);

// Serve frontend build in production
app.use(express.static(path.join(__dirname, "../../frontend/dist")));

app.get(/.*/, (req, res) => {
    res.sendFile(path.join(__dirname, "../../frontend/dist/index.html"));
});

// Connect to MongoDB and start the server
const start = async () => {
    const requiredVariables = [
        "DB_USER",
        "DB_PASSWORD",
        "DB_CLUSTER",
        "DB_NAME"
    ];

    const missingVariables = requiredVariables.filter(
        (variable) => !process.env[variable]
    );

    if (missingVariables.length > 0) {
        throw new Error(
            `Missing environment variables: ${missingVariables.join(", ")}`
        );
    }

    // Encode credentials to safely handle special characters
    const username = encodeURIComponent(process.env.DB_USER);
    const password = encodeURIComponent(process.env.DB_PASSWORD);

    const uri = `mongodb+srv://${username}:${password}@${process.env.DB_CLUSTER}/${process.env.DB_NAME}?retryWrites=true&w=majority`;

    await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000
    });

    console.log(`MongoDB connected: ${mongoose.connection.host}`);
    console.log(`Database: ${mongoose.connection.name}`);

    // Initialize Socket.IO
    connectToSocket(server);

    server.listen(PORT, () => {
        console.log(`Server is running on port ${PORT}`);
    });
};

start().catch((error) => {
    console.error("Failed to start server:", error.message);
    process.exit(1);
});
