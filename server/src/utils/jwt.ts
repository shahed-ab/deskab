import jwt from "jsonwebtoken";

const ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || "deskab_default_access_secret_do_not_use_in_prod";
const REFRESH_SECRET =
  process.env.JWT_REFRESH_SECRET || "deskab_default_refresh_secret_do_not_use_in_prod";

export interface AccessTokenPayload {
  userId: string;
  email: string;
}

export interface RefreshTokenPayload {
  userId: string;
  tokenVersion: number;
}

export const generateAccessToken = (payload: AccessTokenPayload): string => {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: "15m" });
};

export const generateRefreshToken = (payload: RefreshTokenPayload, remember = false): string => {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: remember ? "30d" : "7d" });
};

export const verifyAccessToken = (token: string): AccessTokenPayload => {
  return jwt.verify(token, ACCESS_SECRET) as AccessTokenPayload;
};

export const verifyRefreshToken = (token: string): RefreshTokenPayload => {
  return jwt.verify(token, REFRESH_SECRET) as RefreshTokenPayload;
};
