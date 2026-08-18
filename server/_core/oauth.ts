import { COOKIE_NAME, ONE_YEAR_MS, OAUTH_STATE_COOKIE, decodeOAuthState, encodeOAuthState } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { ENV } from "./env";
import { sdk } from "./sdk";

/** Deep link aplikasi SISDU yang diizinkan menerima sesi native. */
const MOBILE_REDIRECT_URI = "manussmsdarululumapp://oauth/callback";

function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  return typeof value === "string" ? value : undefined;
}

function getRequestOrigin(req: Request): string {
  const forwardedProto = req.headers["x-forwarded-proto"];
  const protocol = (Array.isArray(forwardedProto) ? forwardedProto[0] : forwardedProto)?.split(",")[0] || req.protocol;
  return `${protocol}://${req.get("host")}`;
}

function isApprovedMobileRedirectUri(value: string | undefined): value is typeof MOBILE_REDIRECT_URI {
  return value === MOBILE_REDIRECT_URI;
}

/** Menyimpan/menyegarkan pengguna lalu menerbitkan token sesi yang sama untuk web dan native. */
async function createSharedSession(code: string, state: string) {
  const tokenResponse = await sdk.exchangeCodeForToken(code, state);
  const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

  if (!userInfo.openId) {
    throw new Error("openId missing from user info");
  }

  await db.upsertUser({
    openId: userInfo.openId,
    name: userInfo.name || null,
    email: userInfo.email ?? null,
    loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
    lastSignedIn: new Date(),
  });

  const sessionToken = await sdk.createSessionToken(userInfo.openId, {
    name: userInfo.name || "",
    expiresInMs: ONE_YEAR_MS,
  });
  return { sessionToken };
}

export function registerOAuthRoutes(app: Express) {
  /**
   * Login aplikasi native dimulai di website. Dengan ini OAuth provider, tabel
   * pengguna, dan JWT sesi seluruhnya dimiliki oleh backend sekolah yang sama.
   */
  app.get("/api/oauth/mobile/start", (req: Request, res: Response) => {
    const mobileRedirectUri = getQueryParam(req, "redirect_uri");
    if (!isApprovedMobileRedirectUri(mobileRedirectUri)) {
      res.status(400).json({ error: "unsupported mobile redirect URI" });
      return;
    }
    if (!ENV.oAuthPortalUrl || !ENV.appId) {
      res.status(500).json({ error: "OAuth website is not configured" });
      return;
    }

    const nonce = crypto.randomUUID();
    const callbackUri = `${getRequestOrigin(req)}/api/oauth/mobile/callback`;
    const state = encodeOAuthState({ redirectUri: callbackUri, nonce, mobileRedirectUri });
    res.cookie(OAUTH_STATE_COOKIE, nonce, {
      httpOnly: true,
      secure: true,
      sameSite: "none",
      path: "/",
      maxAge: 10 * 60 * 1000,
    });

    const loginUrl = new URL(`${ENV.oAuthPortalUrl}/app-auth`);
    loginUrl.searchParams.set("appId", ENV.appId);
    loginUrl.searchParams.set("redirectUri", callbackUri);
    loginUrl.searchParams.set("state", state);
    loginUrl.searchParams.set("type", "signIn");
    res.redirect(302, loginUrl.toString());
  });

  app.get("/api/oauth/mobile/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    const oauthState = decodeOAuthState(state);
    const expectedNonce = parseCookieHeader(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    if (!oauthState.nonce || oauthState.nonce !== expectedNonce || !isApprovedMobileRedirectUri(oauthState.mobileRedirectUri)) {
      res.status(403).json({ error: "invalid mobile oauth state" });
      return;
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });

    try {
      const { sessionToken } = await createSharedSession(code, state);
      const deepLink = new URL(oauthState.mobileRedirectUri);
      deepLink.searchParams.set("sessionToken", sessionToken);
      res.redirect(302, deepLink.toString());
    } catch (error) {
      console.error("[OAuth] Mobile callback failed", error);
      res.status(500).json({ error: "mobile OAuth callback failed" });
    }
  });

  app.get("/api/oauth/callback", async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");

    if (!code || !state) {
      res.status(400).json({ error: "code and state are required" });
      return;
    }

    const oauthState = decodeOAuthState(state);
    const expectedNonce = parseCookieHeader(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    if (!oauthState.nonce || oauthState.nonce !== expectedNonce) {
      res.status(403).json({ error: "invalid oauth state" });
      return;
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });

    try {
      const { sessionToken } = await createSharedSession(code, state);
      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      const returnTo = typeof oauthState.returnTo === "string" && oauthState.returnTo.startsWith("/") && !oauthState.returnTo.startsWith("//") ? oauthState.returnTo : "/";
      res.redirect(302, returnTo);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  });
}
