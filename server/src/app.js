const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const authRoutes = require('./routes/auth.routes');
const playerRoutes = require('./routes/player.routes');
const overlayRoutes = require('./routes/overlay.routes');
const { RoneApiError } = require('./services/rone.service');

function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  app.use(
    cors({
      origin: clientUrl,
      credentials: true,
    })
  );

  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      data: null,
      message: 'Too many requests. Please slow down.',
    },
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (req, res) => {
    res.status(200).json({
      success: true,
      data: {
        status: 'ok',
        uptime: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
      message: 'Backend is healthy.',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/player', playerRoutes);
  app.use('/api/overlay', overlayRoutes);

  app.use('/api/*', (req, res) => {
    res.status(404).json({
      success: false,
      data: null,
      message: 'API endpoint not found.',
    });
  });

  // Centralized error handler (PRD Section 11 & 16 - never expose internal errors or tokens)
  app.use((err, req, res, next) => {
    if (err instanceof RoneApiError) {
      return res.status(err.statusCode || 502).json({
        success: false,
        data: null,
        message: err.message,
      });
    }

    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Invalid JSON request body.',
      });
    }

    console.error(`[Error] ${req.method} ${req.path}: ${err?.message || 'Unknown error'}`);

    return res.status(500).json({
      success: false,
      data: null,
      message: 'Something went wrong. Please try again later.',
    });
  });

  return app;
}

module.exports = { createApp };
