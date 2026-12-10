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

// Trust Render's proxy so express-rate-limit can read the real client IP
app.set('trust proxy', 1);

// CORS — allow same-origin in production; allow localhost in development
const allowedOrigins = process.env.CLIENT_ORIGIN
  ? [process.env.CLIENT_ORIGIN]
  : ['http://localhost:5173', 'http://localhost:3000'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));

// Applying middleware and security to all routes
app.use(express.json());
app.use(helmet());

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