const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const path = require('path');

// Getting routes config
const userRoutes = require('./routes/userRoutes');
const foodRoutes = require('./routes/foodRoutes');
const trackRoutes = require('./routes/trackRoutes');

// Creating server
const app = express();

// Applying middleware and security to all routes
app.use(express.json());
app.use(helmet());
app.use(cors());

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/foods", foodRoutes);
app.use("/api/tracks", trackRoutes);

// Serve Vite frontend build
const frontendDistPath = path.join(__dirname, "frontend", "dist");
app.use(express.static(frontendDistPath));

// SPA fallback for client-side routes (Express 5 compatible)
app.get("/{*splat}", (req, res) => {
  res.sendFile(path.join(frontendDistPath, "index.html"));
});

module.exports = app;