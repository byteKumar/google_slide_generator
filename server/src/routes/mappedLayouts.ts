import express from "express";
import { NeonDBService } from "../services/NeonDBService";

export function createMappedLayoutsRouter() {
  const router = express.Router();

  // Fetch all mapped layouts
  router.get("/", async (_req, res) => {
    try {
      const neon = NeonDBService.getInstance(process.env.DATABASE_URL!);
      const layouts = await neon.getAllLayoutsIdAndName();
      return res.json({ layouts });
    } catch (error) {
      console.error("Error fetching mapped layouts:", error);
      return res.status(500).json({ error: "Failed to fetch mapped layouts" });
    }
  });

  return router;
}