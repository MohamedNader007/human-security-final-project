import { Router, Request, Response } from 'express';
import { oauth2Auth, AuthRequest } from '../middleware/auth';
import { authRateLimiter } from '../middleware/rateLimiter';
import {
  generateState,
  getAuthorizationUrl,
  exchangeCodeForToken,
  getUserInfo,
  storeToken,
  getToken,
} from '../auth/oauth2';
import { createError } from '../middleware/errorHandler';
import { randomBytes } from 'crypto';

const router = Router();

// Store state values temporarily (in production, use Redis or session store)
const stateStore: { [state: string]: boolean } = {};

/**
 * @swagger
 * /oauth2/login:
 *   get:
 *     summary: Initiate OAuth 2.0 login flow (redirects to Google)
 *     description: Initiates the OAuth 2.0 authorization code flow with Google. This endpoint redirects the user to Google's consent page. After authorization, Google redirects back to /oauth2/callback.
 *     tags: [OAuth 2.0]
 *     responses:
 *       302:
 *         description: Redirects to Google OAuth consent page
 *         headers:
 *           Location:
 *             description: Google OAuth authorization URL
 *             schema:
 *               type: string
 */
router.get('/login', (req: Request, res: Response) => {
  const state = generateState();
  stateStore[state] = true;

  // Store state in session (using cookie for simplicity)
  res.cookie('oauthState', state, {
    httpOnly: true,
    maxAge: 10 * 60 * 1000, // 10 minutes
  });

  const authUrl = getAuthorizationUrl(state);
  res.redirect(authUrl);
});

/**
 * @swagger
 * /oauth2/callback:
 *   get:
 *     summary: OAuth 2.0 callback endpoint (handled by Google)
 *     description: This endpoint is called by Google after user authorization. It exchanges the authorization code for an access token and creates a session. This endpoint is typically not called directly by clients.
 *     tags: [OAuth 2.0]
 *     parameters:
 *       - in: query
 *         name: code
 *         required: true
 *         description: Authorization code from Google
 *         schema:
 *           type: string
 *       - in: query
 *         name: state
 *         required: true
 *         description: State parameter for CSRF protection
 *         schema:
 *           type: string
 *       - in: query
 *         name: error
 *         required: false
 *         description: Error code if authorization was denied
 *         schema:
 *           type: string
 *     responses:
 *       302:
 *         description: Redirects to frontend with session ID
 *         headers:
 *           Location:
 *             description: Frontend URL with oauth=success parameter
 *             schema:
 *               type: string
 *       400:
 *         description: Invalid callback parameters
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *       500:
 *         description: Server error during token exchange
 */
router.get('/callback', async (req: Request, res: Response) => {
  const { code, state, error } = req.query;
  const storedState = req.cookies?.oauthState;

  // Clean up state cookie
  res.clearCookie('oauthState');

  if (error) {
    throw createError(`OAuth error: ${error}`, 400);
  }

  if (!code || !state) {
    throw createError('Missing code or state parameter', 400);
  }

  if (state !== storedState || !stateStore[state]) {
    throw createError('Invalid state parameter', 400);
  }

  // Clean up state from store
  delete stateStore[state];

  try {
    const { accessToken, expiresIn } = await exchangeCodeForToken(code as string);
    const userInfo = await getUserInfo(accessToken);

    // Generate a session ID for this user
    const sessionId = randomBytes(32).toString('hex');
    storeToken(sessionId, accessToken, expiresIn);

    // Store session ID in cookie
    res.cookie('oauthSessionId', sessionId, {
      httpOnly: true,
      maxAge: expiresIn * 1000,
    });

    // Redirect to frontend with success message
    res.redirect(`/?oauth=success&sessionId=${sessionId}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'OAuth callback failed';
    throw createError(message, 500);
  }
});

/**
 * @swagger
 * /oauth2/user:
 *   get:
 *     summary: Get OAuth user profile (requires OAuth session)
 *     description: Retrieve the authenticated Google user's profile. Requires a valid OAuth session ID (obtained after completing the OAuth flow via /oauth2/login). The session ID can be passed as a query parameter or stored in a cookie.
 *     tags: [OAuth 2.0]
 *     parameters:
 *       - in: query
 *         name: sessionId
 *         required: false
 *         description: OAuth session ID (can also be provided via cookie)
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Success response
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 endpoint:
 *                   type: string
 *                   example: oauth2
 *                 message:
 *                   type: string
 *                   example: Successfully retrieved OAuth user profile
 *                 user:
 *                   type: object
 *                   properties:
 *                     id:
 *                       type: string
 *                       description: Google user ID
 *                     email:
 *                       type: string
 *                       format: email
 *                     name:
 *                       type: string
 *                     picture:
 *                       type: string
 *                       format: uri
 *                 timestamp:
 *                   type: string
 *                   format: date-time
 *       401:
 *         description: Unauthorized - OAuth session not found or expired
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: object
 *       429:
 *         description: Too many requests - Rate limit exceeded
 *       500:
 *         description: Server error fetching user info
 */
router.get('/user', authRateLimiter, oauth2Auth, async (req: AuthRequest, res: Response) => {
  if (!req.oauthSessionId) {
    throw createError('OAuth session not found', 401);
  }

  const accessToken = getToken(req.oauthSessionId);

  if (!accessToken) {
    throw createError('OAuth token not found', 401);
  }

  try {
    const userInfo = await getUserInfo(accessToken);

    res.json({
      endpoint: 'oauth2',
      message: 'Successfully retrieved OAuth user profile',
      user: userInfo,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to fetch user info';
    throw createError(message, 500);
  }
});

export default router;

