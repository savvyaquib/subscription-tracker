import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import path from "path";
import { fileURLToPath } from "url";
import { PORT, NODE_ENV } from "./config/env.js";
import connectToDatabase from "./database/mongodb.js";
import authRouter from "./routes/auth.routes.js";
import userRouter from "./routes/user.routes.js";
import subscriptionRouter from "./routes/subscription.routes.js";
import errorMiddleware from "./middlewares/error.middleware.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// ── CORS ─────────────────────────────────────────────────────
app.use(
  cors({
    origin: NODE_ENV === "production" ? process.env.FRONTEND_URL : "*",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// ── BODY PARSING ─────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());

// ── STATIC FILES ─────────────────────────────────────────────
app.use(express.static(path.join(__dirname, "public")));

// ── API ROUTES ────────────────────────────────────────────────
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/subscriptions", subscriptionRouter);

// ── SPA FALLBACK ─────────────────────────────────────────────
// Serve index.html for any non-API route (supports client-side nav)
app.get(/^(?!\/api).*/, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// ── ERROR MIDDLEWARE ─────────────────────────────────────────
app.use(errorMiddleware);

// ── START ────────────────────────────────────────────────────
app.listen(PORT, async () => {
  console.log(`\n🚀 SubTrack running at http://localhost:${PORT}`);
  console.log(`   Environment: ${NODE_ENV}`);
  await connectToDatabase();
});

export default app;
