import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";

import cors from "cors";
import type { DBService } from "./interfaces/DBService";
import { NeonDBService } from "./services/NeonDBService";
import type { GoogleAuthService } from "./interfaces/GoogleAuthService";
import { GoogleAuthServiceImpl } from "./services/GoogleAuthServiceImpl";
import { MongoDBClient } from "./services/MongoDBClient";
import { createAuthRouter } from "./routes/auth";
import { createThemesRouter } from "./routes/themes";
import { createLayoutsRouter } from "./routes/layouts";
import { createPresentationsRouter } from "./routes/presentations";
import { createContentModelsRouter } from "./routes/contentModels";
import { createMappedLayoutsRouter } from "./routes/mappedLayouts";

dotenv.config();
const app = express();
app.use(express.json());
app.use(cookieParser());

// Configure CORS for both development and production
const allowedOrigins =
  process.env.NODE_ENV === "production"
    ? [process.env.FRONTEND_URL]
    : ["http://localhost:5173"];

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);

      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  })
);

// Initialize services once at startup
const mongoClient = MongoDBClient.getInstance(process.env.MONGO_URI!);
const dbService = NeonDBService.getInstance(process.env.DATABASE_URL!);
const googleService = new GoogleAuthServiceImpl(dbService);

// Create routers once with initialized services
const authRouter = createAuthRouter(googleService, dbService);
const themesRouter = createThemesRouter(dbService);
const presentationsRouter = createPresentationsRouter(googleService, dbService);
const layoutsRouter = createLayoutsRouter(dbService);
const contentModelsRouter = createContentModelsRouter();

// Mount the pre-created routers
app.use("/api/auth", authRouter);
app.use("/api/themes", themesRouter);
app.use("/api/presentation", presentationsRouter);
app.use("/api/layouts", layoutsRouter);
app.use("/api/content-models", contentModelsRouter);
app.use("/api/layouts-id-name", createMappedLayoutsRouter());

// Also mount auth routes at /auth for compatibility with OAuth redirects
app.use("/auth", authRouter);

app.get("/api/ppt/get", async (req, res) => {
  res.json(await mongoClient.getAllPpt());
});

// Delete individual slide endpoint
app.post("/api/slide/delete", async (req, res) => {
  try {
    const { presentationId, slideId } = req.body;

    if (!presentationId || !slideId) {
      return res.status(400).json({
        success: false,
        message: "presentationId and slideId are required",
      });
    }

    await mongoClient.deleteSlide(presentationId, slideId);

    res.status(200).json({
      success: true,
      message: "Slide deleted successfully",
    });
  } catch (error: any) {
    console.error("❌ Error deleting slide:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to delete slide",
    });
  }
});

app.post("/api/ppt/update", async (req, res) => {
  const json = req.body;
  const { getSession } = await import('./lib/session');
  const user = getSession(req);

  // Get user information if available
  let userInfo = null;
  if (user?.id) {
    try {
      userInfo = await dbService.getUserToken(user.id);
    } catch (error) {
      console.error("Error fetching user info:", error);
    }
  }

  await mongoClient
    .saveDeck(json.pptJson, json.slidesArr, json.themes, userInfo)
    .then(() => {
      res
        .status(200)
        .json({ success: true, message: "Deck saved successfully" });
    })
    .catch((err) => {
      console.error("❌ Server: Error saving deck:", err);
      res.status(500).json({ success: false, message: "Failed to save deck" });
    });
});
// Catch-all 404 for unmatched API routes
app.use((req, res, next) => {
  res.status(404).json({ error: "Not Found", path: req.path });
});
// Export app for serverless deployment (Vercel)
export default app;

