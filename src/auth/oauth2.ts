import axios from 'axios';
import { env } from '../config/env';
import { OAuthTokenStore, GoogleUserInfo } from '../types';
import { randomBytes } from 'crypto';

// In-memory token store (in production, use Redis or database)
const tokenStore: OAuthTokenStore = {};

// Google OAuth 2.0 endpoints
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v2/userinfo';

export function generateState(): string {
  return randomBytes(32).toString('hex');
}

export function getAuthorizationUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: env.OAUTH_CLIENT_ID,
    redirect_uri: env.OAUTH_CALLBACK_URL,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'consent',
    state,
  });

  return `${GOOGLE_AUTH_URL}?${params.toString()}`;
}

export async function exchangeCodeForToken(
  code: string
): Promise<{ accessToken: string; refreshToken?: string; expiresIn: number }> {
  try {
    const response = await axios.post(GOOGLE_TOKEN_URL, {
      client_id: env.OAUTH_CLIENT_ID,
      client_secret: env.OAUTH_CLIENT_SECRET,
      code,
      grant_type: 'authorization_code',
      redirect_uri: env.OAUTH_CALLBACK_URL,
    });

    const { access_token, refresh_token, expires_in } = response.data;

    return {
      accessToken: access_token,
      refreshToken: refresh_token,
      expiresIn: expires_in || 3600,
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Failed to exchange code for token: ${error.response?.data?.error_description || error.message}`
      );
    }
    throw new Error('Failed to exchange code for token');
  }
}

export async function getUserInfo(accessToken: string): Promise<GoogleUserInfo> {
  try {
    const response = await axios.get(GOOGLE_USERINFO_URL, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    return {
      id: response.data.id,
      email: response.data.email,
      name: response.data.name,
      picture: response.data.picture,
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Failed to fetch user info: ${error.response?.data?.error_description || error.message}`
      );
    }
    throw new Error('Failed to fetch user info');
  }
}

export function storeToken(sessionId: string, accessToken: string, expiresIn: number): void {
  tokenStore[sessionId] = {
    accessToken,
    expiresAt: Date.now() + expiresIn * 1000,
  };
}

export function getToken(sessionId: string): string | null {
  const tokenData = tokenStore[sessionId];
  if (!tokenData) {
    return null;
  }

  // Check if token is expired
  if (Date.now() >= tokenData.expiresAt) {
    delete tokenStore[sessionId];
    return null;
  }

  return tokenData.accessToken;
}

export function clearToken(sessionId: string): void {
  delete tokenStore[sessionId];
}

