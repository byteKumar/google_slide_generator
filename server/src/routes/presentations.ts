import express, { type Request } from "express";
import { google } from "googleapis";
import type { GoogleAuthService } from "../interfaces/GoogleAuthService";
import { applyThemesToSlides } from "../themeUtils";
import { createPresentation, createEmptyPresentation, deleteAllSlides, updatePresentationTitle } from "../slideGenerator";
import type { DBService } from "../interfaces/DBService";
import { createUniqueSlideFromLayoutData } from "../models/slides/layoutLoader";
import { requireAuth } from "../middleware/auth";

export function createPresentationsRouter(
  googleService: GoogleAuthService,
  dbService: DBService
) {
  const router = express.Router();

  router.post("/create-presentation", requireAuth, async (req: Request, res) => {
    const { presentationTitle } = req.body;

    const userId = req.user!.id;

    try {
      // Move authentication logic INSIDE try-catch
      const client = await googleService.getClientForUser(userId);
      const slidesApi = google.slides({ version: "v1", auth: client });
      
      const result = await createEmptyPresentation(slidesApi, presentationTitle);
      res.json(result);
    } catch (err: any) {
      console.error("Presentation creation error:", err);
      
      // Handle specific authentication errors
      if (err.message?.includes("User not authenticated") || 
          err.message?.includes("Token refresh failed") ||
          err.message?.includes("No access, refresh token")) {
        return res.status(401).json({ 
          error: "Authentication expired", 
          redirectTo: "/login",
          message: "Please log in again" 
        });
      }
      
      res.status(500).json({ 
        error: "Failed to create presentation",
        message: err.message || "Unknown error"
      });
    }
  });

  router.patch("/update-presentation-title", requireAuth, async (req: Request, res) => {
    const { presentationId, title } = req.body;

    const userId = req.user!.id;
    const client = await googleService.getClientForUser(userId);

    try {
      const result = await updatePresentationTitle(client, presentationId, title);
      console.log("Presentation title updated:", result);
      res.json({ success: true, title: title });
    } catch (err) {
      console.error(err);
      res.status(500).send("failed to update presentation title");
    }
  });

  router.post("/create", requireAuth, async (req: Request, res) => {
    const userId = req.user!.id;
    const { slides, presentationId, themes } = req.body;

    try {
      const client = await googleService.getClientForUser(userId);
      const slidesApi = google.slides({ version: "v1", auth: client });

      const themedSlides = applyThemesToSlides(slides, themes);

      const url = await createPresentation(slidesApi, themedSlides, presentationId);

      console.log("Generated ppt url: ", url);
      res.json({ url: url });
    } catch (error: any) {
      console.error("Presentation creation error:", error);

      if (error.message?.includes("re-authenticate with consent")) {
        return res.status(401).json({
          error: "Authentication required",
          needsConsent: true,
          message: "Please log in again to grant necessary permissions",
        });
      }

      res.status(500).json({ error: "Failed to create presentation" });
    }
  });

  router.post("/create/akqa", requireAuth, async (req: Request, res) => {
    const userId = req.user!.id;
    const { slides, presentationId, themes } = req.body;

    try {
      const client = await googleService.getClientForUser(userId);
      const slidesApi = google.slides({ version: "v1", auth: client });

      const themedSlides = applyThemesToSlides(slides, themes);

      if (presentationId) {
        await deleteAllSlides(presentationId, slidesApi);
      }

      let requests: any[] = [];

      if (Array.isArray(slides) && slides.length > 0) {
        for (const s of slides) {
          if (!s?.slideId || !s?.layout) continue;
          try {
            const layout = await dbService.getLayoutById(String(s.layout));
            if (!layout) continue;

            const slideModel = createUniqueSlideFromLayoutData(layout.data, {
              slideIdOverride: String(s.slideId),
              inputs: s.inputs || {},
            });

            const elementRequests = slideModel.toBatchRequests();
            requests.push(
              { createSlide: { objectId: String(s.slideId) } },
              ...elementRequests,
            );
          } catch (e) {
            console.error("Failed to apply custom layout slide:", e);
          }
        }
      }

      if (requests.length > 0) {
        await slidesApi.presentations.batchUpdate({
          presentationId: presentationId as string,
          requestBody: { requests },
        });
      }

      const url = `https://docs.google.com/presentation/d/${presentationId as string}/edit`;

      console.log("Generated ppt url: ", url);
      res.json({ url: url });
    } catch (error: any) {
      console.error("Presentation creation error:", error);

      if (error.message?.includes("re-authenticate with consent")) {
        return res.status(401).json({
          error: "Authentication required",
          needsConsent: true,
          message: "Please log in again to grant necessary permissions",
        });
      }

      res.status(500).json({ error: "Failed to create presentation" });
    }
  });

  router.get("/google/get-slides", requireAuth, async (req: Request, res) => {
    const userId = req.user!.id;

    try {
      const client = await googleService.getClientForUser(userId);
      const slidesApi = google.slides({ version: "v1", auth: client });
      const presentationId = req.body.presentationId;
      const res2 = await slidesApi.presentations.get({ presentationId: presentationId as string });

      res.json(res2);
    } catch (error: any) {
      console.error("Presentation creation error:", error);

      if (error.message?.includes("re-authenticate with consent")) {
        return res.status(401).json({
          error: "Authentication required",
          needsConsent: true,
          message: "Please log in again to grant necessary permissions",
        });
      }
    }
  });

  router.post("/test/createppt/batchrequests", requireAuth, async (req: Request, res) => {
    const userId = req.user!.id;

    try {
      console.log("req.body", req.body);
      const client = await googleService.getClientForUser(userId);
      const slidesApi = google.slides({ version: "v1", auth: client });

      const createRes = await slidesApi.presentations.create({
        requestBody: { title: "My New Deck" },
      });
      const presentationId = createRes.data.presentationId;

      const slideId = req.body.slideId;
      console.log("slideId", slideId);

      await slidesApi.presentations.batchUpdate({
        presentationId: presentationId as string,
        requestBody: {
          requests: [{ createSlide: { objectId: slideId as string } }],
        },
      });

      const batchRequests = req.body.batchRequests;
      if (!Array.isArray(batchRequests) || batchRequests.length === 0) {
        return res
          .status(400)
          .json({ error: "batchRequests missing or invalid." });
      }

      await slidesApi.presentations.batchUpdate({
        presentationId: presentationId as string,
        requestBody: {
          requests: batchRequests as any[],
        },
      });

      const url = `https://docs.google.com/presentation/d/${presentationId}/edit`;

      return res.status(200).json({ url });
    } catch (error: any) {
      console.log("error", error);
      return res.status(500).json({ error: error.message });
    }
  });

  // Check access to a Google Slides presentation
  router.get("/access/:presentationId", requireAuth, async (req: Request, res) => {
    const userId = req.user!.id;

    const { presentationId } = req.params;

    try {
      const client = await googleService.getClientForUser(userId);
      const driveApi = google.drive({ version: "v3", auth: client });

      // Try to get presentation info to check access
      try {

        // Get detailed permission info from Drive API
        let accessType = "unknown";
        let canEdit = false;
        let canView = false;
        
        try {
          const fileResponse = await driveApi.files.get({
            fileId: presentationId,
            fields: "permissions,capabilities"
          });

          console.log("fileResponse", JSON.stringify(fileResponse, null, 2));

          // Check capabilities to determine access type
          const capabilities = fileResponse.data.capabilities;
          canEdit = capabilities?.canEdit || false;
          canView = capabilities?.canReadRevisions || capabilities?.canComment || true; // If we can get it, we can view it
          
          if (canEdit) {
            accessType = "edit";
          } else if (canView) {
            accessType = "view";
          }

        } catch (driveError) {
          // If Drive API fails, fall back to basic access check
          console.warn("Could not get detailed permissions from Drive API:", driveError);
          accessType = "view"; // If we can get the presentation, we at least have view access
          canView = true;
        }

        return res.json({
          hasAccess: true,
          accessType,
          permissions: {
            canEdit,
            canView
          },
          presentationId,
          message: "Access granted"
        });

      } catch (slidesError: any) {
        // If we can't access the presentation
        if (slidesError.code === 403) {
          return res.json({
            hasAccess: false,
            accessType: "none",
            permissions: {
              canEdit: false,
              canView: false
            },
            presentationId,
            message: "Access denied - insufficient permissions"
          });
        }
        
        if (slidesError.code === 404) {
          return res.status(404).json({
            hasAccess: false,
            accessType: "none",
            permissions: {
              canEdit: false,
              canView: false
            },
            presentationId,
            message: "Presentation not found"
          });
        }

        throw slidesError; // Re-throw other errors
      }

    } catch (error: any) {
      console.error("Error checking presentation access:", error);
      
      // Handle authentication errors
      if (error.message?.includes("User not authenticated") || 
          error.message?.includes("Token refresh failed") ||
          error.message?.includes("No access, refresh token")) {
        return res.status(401).json({ 
          error: "Authentication expired", 
          redirectTo: "/login",
          message: "Please log in again" 
        });
      }
      
      res.status(500).json({ 
        error: "Failed to check presentation access",
        message: error.message || "Unknown error",
        presentationId
      });
    }
  });

  

  return router;
}


