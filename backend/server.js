// Importing required built-in and third-party modules
import express from "express"; // Import Express framework
import path from "path"; // Import path module for file paths
import { fileURLToPath } from "url"; // Convert URL to file path
import fs from "fs"; // File system module
import { WebSocketServer } from "ws"; // WebSocket server
import mongoose from "mongoose"; // MongoDB ORM
import crypto from "crypto"; // Cryptographic functions
import User from "./models/User.js";

// Create file path references for ES modules
const __filename = fileURLToPath(import.meta.url); // Get current file path
const __dirname = path.dirname(__filename); // Get current directory path

// Create an Express application
const app = express(); // Initialize Express app
const PORT = 5000; // Define port number

// Custom middleware to log every incoming request
app.use((req, res, next) => { // Middleware function that runs before every request
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`); // Log request info
  next(); // Pass control to next middleware
});

// Middleware to parse JSON and serve static files
app.use(express.json()); // Parse JSON request bodies
app.use(express.static(path.join(__dirname, "public"))); // Serve static files from "public" folder

// Default route → Login page
app.get("/", (req, res) => { // Route for home page
  res.sendFile(path.join(__dirname, "public/html/login.html")); // Serve login page
});

// A helper function that greets a user
function greetUser(name) { // Function to generate greeting message
  return `Hello, ${name}! Welcome to the server.`; // Return greeting
}

// Route to check server status
app.get("/api/status", (req, res) => { // Simple API endpoint
  res.json({
    status: "✅ Server is running smoothly", // Status message
    uptime: process.uptime(), // Server uptime in seconds
    timestamp: new Date(), // Current date/time
  });
});

// Route that greets a user using URL parameter
app.get("/api/greet/:name", (req, res) => { // Dynamic route for greeting
  res.send(greetUser(req.params.name)); // Send personalized greeting
});

// Route that fetches a random joke from external API
app.get("/api/joke", async (req, res) => { // Joke route
  try {
    const response = await fetch("https://official-joke-api.appspot.com/random_joke"); // Fetch from API
    const data = await response.json(); // Convert response to JSON
    res.json(data); // Send joke
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch joke" }); // Handle fetch error
  }
});

// Route to write a file
app.get("/api/writefile", (req, res) => { // Write file route
  fs.writeFileSync("message.txt", "Hello! This file was created by Node.js."); // Write file
  res.send("📝 File created successfully!"); // Confirmation
});

// Route to read a file
app.get("/api/readfile", (req, res) => { // Read file route
  const content = fs.readFileSync("message.txt", "utf8"); // Read file content
  res.send(`📄 File content: ${content}`); // Send file content
});

// ❌ Removed JWT login and token functionality as requested

// Simple in-memory cache object
const cache = {}; // Temporary data store

// Route that caches time for 10 seconds
app.get("/api/time", (req, res) => { // Cache route
  if (cache.time && Date.now() - cache.time.timestamp < 10000) { // If cache fresh
    return res.json({ time: cache.time.value, cached: true }); // Return cached value
  }
  const value = new Date().toISOString(); // New timestamp
  cache.time = { value, timestamp: Date.now() }; // Save to cache
  res.json({ time: value, cached: false }); // Return fresh value
});

// Set EJS as the template engine
app.set("view engine", "ejs"); // Set EJS

// EJS render example route
app.get("/ejs-demo", (req, res) => { // EJS demo route
  res.render("template", { title: "EJS Example", message: "Rendered using EJS!" }); // Render EJS view
});

// Connect to MongoDB using Mongoose
mongoose
  .connect("mongodb://127.0.0.1:27017/testdb", { // MongoDB connection string
    useNewUrlParser: true, // Use new parser
    useUnifiedTopology: true, // Use new engine
  })
  .then(() => console.log("🟢 Connected to MongoDB successfully")) // Connection success
  .catch((err) => console.error("🔴 MongoDB connection error:", err.message)); // Log errors

// Route that generates MD5 + SHA256 Hashes
app.get("/api/hash/:text", (req, res) => { // Hash route
  const text = req.params.text; // Extract text parameter
  const md5 = crypto.createHash("md5").update(text).digest("hex"); // MD5 hash
  const sha = crypto.createHash("sha256").update(text).digest("hex"); // SHA256 hash
  res.json({ original: text, md5, sha }); // Return both hashes
});
// ======================= STORE LOGIN DATA TO MONGODB =======================

// Route to save login data from login.html
app.post("/api/login-data", async (req, res) => { 
  try {
    const { username, password, userType } = req.body; // Extract data from frontend

    // Create new document
    const newUser = new User({
      username,
      password,
      userType,
      loginTime: new Date()
    });

    await newUser.save(); // Save to MongoDB

    res.json({ 
      success: true, 
      message: "Login data stored in MongoDB successfully!" 
    });

  } catch (err) {
    console.error("❌ Error saving login data:", err.message);
    res.status(500).json({ 
      success: false, 
      message: "Database error while saving login data" 
    });
  }
});

// =======================================================================

// Create a WebSocket server
const wsServer = new WebSocketServer({ noServer: true }); // WS server without automatic binding

wsServer.on("connection", (socket) => { // When client connects
  console.log("⚡ New WebSocket client connected!"); // Log connection
  socket.send("Welcome to the WebSocket server!"); // Send welcome message

  socket.on("message", (msg) => { // When message received
    console.log("📩 Message received:", msg.toString()); // Log message
    socket.send(`Server echo: ${msg}`); // Echo message back
  });
});

// Start HTTP server
const server = app.listen(PORT, () => { // Start express server
  console.log(`🚀 HTTP Server running at http://localhost:${PORT}`); // Log address
});

// Upgrade HTTP → WebSocket
server.on("upgrade", (req, socket, head) => { // WebSocket upgrade
  wsServer.handleUpgrade(req, socket, head, (ws) => { // Upgrade protocol
    wsServer.emit("connection", ws, req); // Trigger connection event
  });
});

// Centralized error handler
app.use((err, req, res, next) => { // Error-handling middleware
  console.error("🔥 Express Error Handler:", err.message); // Log error
  res.status(500).json({ error: "Something went wrong on the server!" }); // Error response
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => { // Fatal errors
  console.error("❗ Uncaught Exception:", err.message); // Log
  process.exit(1); // Exit to avoid corrupted state
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (reason) => { // Promise errors
  console.error("❗ Unhandled Rejection:", reason); // Log error
});

// Keep-alive log every 60 sec
setInterval(() => { // Repeating action
  console.log("App is alive:", new Date().toLocaleTimeString()); // Heartbeat log
}, 60000);

// Graceful shutdown
process.on("SIGINT", () => { // On CTRL+C
  console.log("\n🛑 Server shutting down gracefully...");
  process.exit(0); // Exit program
});
