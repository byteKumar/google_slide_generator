import express, { type Request } from "express";
import type { DBService } from "../interfaces/DBService";
import type { GoogleAuthService } from "../interfaces/GoogleAuthService";
import { createSession, getSession, clearSession } from "../lib/session";

export function createAuthRouter(
  googleService: GoogleAuthService,
  dbService: DBService
) {
  const router = express.Router();
  
  // Get frontend URL based on environment
  const getFrontendUrl = () => {
    return process.env.NODE_ENV === 'production' 
      ? process.env.FRONTEND_URL || 'https://gsgen.vercel.app'
      : 'http://localhost:5173';
  };

  // Step 1: Redirect user to Google
  router.get("/", async (req: Request, res) => {
    const user = getSession(req);
    if (user?.id) return res.redirect(`${getFrontendUrl()}/presentations`);

    const forceConsent = req.query.force_consent === "true";
    const url = googleService.generateAuthUrl(forceConsent);
    res.redirect(url);
  });

  // Step 2: Google redirects here with code
  router.get("/callback", async (req: Request, res) => {
    const code = (req.query as any).code as string;

    try {
      const userId = await googleService.handleOAuthCallback(code);
      
      // Get user info from database to create JWT
      const userToken = await dbService.getUserToken(userId);
      if (!userToken) {
        throw new Error("User not found after OAuth callback");
      }

      // Create JWT session
      createSession(res, {
        id: userId,
        email: userToken.user_email,
        name: userToken.user_name,
        accessToken: userToken.access_token,
        refreshToken: userToken.refresh_token,
        expiry: userToken.expiry,
      });

      res.redirect(`${getFrontendUrl()}/presentations`);
    } catch (err: any) {
      console.error("OAuth callback error:", err);

      if (err.message === "MISSING_REFRESH_TOKEN") {
        console.log(
          "New user missing refresh token, redirecting to consent flow"
        );
        return res.redirect("/auth?force_consent=true");
      }

      res.status(500).send("Authentication failed");
    }
  });

  router.get("/logout", (req: Request, res) => {
    clearSession(res);
    res.json({ url: "/login" });
  });

  router.get("/status", async (req: Request, res) => {
       // Disable caching and ETag
       res.set({
        'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
        'Surrogate-Control': 'no-store',
        'ETag': 'false'
      });
    
    const user = getSession(req);
    
    if (user?.id) {
      try {
        const userToken = await dbService.getUserToken(user.id);
        if (userToken) {
          res.json({
            loggedIn: true,
            userId: user.id,
            userInfo: {
              name: userToken.user_name,
              email: userToken.user_email,
            },
          });
        } else {
          res.json({ loggedIn: false });
        }
      } catch (error) {
        console.error("Error fetching user info:", error);
        res.json({ loggedIn: false });
      }
    } else {
      res.json({ loggedIn: false });
    }
  });

  return router;
}


