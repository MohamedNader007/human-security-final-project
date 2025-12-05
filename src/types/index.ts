export interface User {
  id: string;
  username: string;
  password: string;
  role: string;
}

export interface JWTPayload {
  userId: string;
  username: string;
  role: string;
}

export interface OAuthTokenStore {
  [sessionId: string]: {
    accessToken: string;
    refreshToken?: string;
    expiresAt: number;
  };
}

export interface GoogleUserInfo {
  id: string;
  email: string;
  name: string;
  picture?: string;
}

