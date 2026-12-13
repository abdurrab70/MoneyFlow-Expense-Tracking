import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";

import { allowedOrigins } from "./config/env.js";
import { enforceTrustedOrigin } from "./middleware/origin.middleware.js";

import authRoutes from "./routes/auth.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";
import noteRoutes from "./routes/note.routes.js";
import reportRoutes from "./routes/report.routes.js";
import adminRoutes from "./routes/admin.routes.js";

import { notFound, errorHandler } from "./middleware/error.middleware.js";

// --------------------------------------------------
// Express Application
// --------------------------------------------------

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", process.env.NODE_ENV === "production" ? 1 : false);

// --------------------------------------------------
// Security Middleware
// --------------------------------------------------

app.use(
  helmet({
    crossOriginOpenerPolicy: {
      policy: "same-origin-allow-popups",
    },
  }),
);

// --------------------------------------------------
// CORS Configuration
// --------------------------------------------------

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Origin is not allowed by CORS."));
    },

    credentials: true,

    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],

    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

// --------------------------------------------------
// Body & Cookie Parsers
// --------------------------------------------------

app.use(
  express.json({
    limit: "20kb",
    strict: true,
  }),
);

app.use(
  express.urlencoded({
    extended: false,
    limit: "20kb",
  }),
);

app.use(cookieParser());
app.use(enforceTrustedOrigin);

// --------------------------------------------------
// API Rate Limiter
// --------------------------------------------------

app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    message: {
      success: false,
      code: "RATE_LIMITED",
      message: "Too many requests. Please try again later.",
    },
  }),
);

// --------------------------------------------------
// Root API Status Page
// --------------------------------------------------

app.get("/", (_req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;

  const databaseStatus = isDbConnected
    ? "MongoDB Connected"
    : "MongoDB Disconnected";

  const databaseColor = isDbConnected ? "#16a34a" : "#dc2626";

  const timestamp = new Date().toISOString();
  const currentYear = new Date().getFullYear();

  res.status(200).type("html").send(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0"
        />
        <meta name="theme-color" content="#111827" />

        <title>MoneyFlow API Status</title>

        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }

          body {
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 24px;
            background: #111827;
            color: #e5e7eb;
            font-family: Arial, Helvetica, sans-serif;
          }

          .container {
            width: 100%;
            max-width: 680px;
            padding: 32px;
            background: #1f2937;
            border: 1px solid #374151;
            border-radius: 12px;
          }

          .header {
            padding-bottom: 24px;
            margin-bottom: 24px;
            border-bottom: 1px solid #374151;
          }

          .brand {
            color: #90D5FF;
            font-size: 26px;
            font-weight: 700;
            letter-spacing: -1px;
          }

          .subtitle {
            margin-top: 9px;
            color: #9ca3af;
            font-size: 14px;
          }

          .status {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            margin-top: 22px;
            padding: 9px 13px;
            color: #86efac;
            background: #14532d33;
            border: 1px solid #166534;
            border-radius: 6px;
            font-size: 13px;
            font-weight: 600;
          }

          .status-dot {
            width: 8px;
            height: 8px;
            background: #22c55e;
            border-radius: 50%;
          }

          .section-title {
            margin-bottom: 14px;
            color: #9ca3af;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 1.5px;
            text-transform: uppercase;
          }

          .details {
            display: grid;
            gap: 12px;
          }

          .item {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 16px;
            background: #111827;
            border: 1px solid #374151;
            border-radius: 7px;
          }

          .label {
            color: #9ca3af;
            font-size: 12px;
          }

          .value {
            color: #f9fafb;
            font-size: 14px;
            font-weight: 600;
            overflow-wrap: anywhere;
          }

          .footer {
            margin-top: 25px;
            padding-top: 18px;
            border-top: 1px solid #374151;
            color: #6b7280;
            font-size: 12px;
            text-align: center;
          }

          @media (max-width: 480px) {
            body {
              padding: 14px;
            }

            .container {
              padding: 22px 17px;
            }

            .brand {
              font-size: 23px;
            }
          }
        </style>
      </head>

      <body>
        <main class="container">

          <header class="header">
            <div class="brand">MoneyFlow</div>

            <p class="subtitle">
              Expense Tracking API · Server Status
            </p>

            <div class="status">
              <span class="status-dot"></span>
              Server is running
            </div>
          </header>

          <section>
            <h2 class="section-title">
              API Information
            </h2>

            <div class="details">

              <div class="item">
                <span class="label">Application</span>
                <span class="value">
                  MoneyFlow Expense Tracking API
                </span>
              </div>

              <div class="item">
                <span class="label">Server</span>
                <span class="value">
                  Server is running smoothly 🚀
                </span>
              </div>

              <div class="item">
                <span class="label">Database</span>
                <span
                  class="value"
                  style="color: ${databaseColor}"
                >
                  ${databaseStatus}
                  ${isDbConnected ? "✅" : "❌"}
                </span>
              </div>

              <div class="item">
                <span class="label">Message</span>
                <span class="value">
                  Happy Coding! 💻
                </span>
              </div>

              <div class="item">
                <span class="label">Timestamp</span>
                <span class="value">
                  ${timestamp}
                </span>
              </div>

            </div>
          </section>

          <footer class="footer">
            © ${currentYear} MoneyFlow · API Status Page
          </footer>

        </main>
      </body>
    </html>
  `);
});

// --------------------------------------------------
// API Health Check
// --------------------------------------------------

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    message: "MoneyFlow API is healthy.",
  });
});

// --------------------------------------------------
// API Routes
// --------------------------------------------------

app.use("/api/auth", authRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/notes", noteRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin", adminRoutes);

// --------------------------------------------------
// Error Handling
// --------------------------------------------------

app.use(notFound);
app.use(errorHandler);

export default app;
