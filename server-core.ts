// Pure, side-effect-free helpers extracted from server.ts so they can be
// regression-tested without starting the Express/Vite server. server.ts calls
// startServer() at module load; importing it in a test would bind a port.
import fs from "node:fs";
import jwt from "jsonwebtoken";

/** Strip markup and dangerous tokens from user-supplied text. */
export function sanitizeString(input: string, maxLength = 5000): string {
  if (typeof input !== "string") return "";
  return input
    .replace(/<[^>]*>/g, "")
    .replace(/javascript:/gi, "")
    .replace(/on\w+=/gi, "")
    .trim()
    .slice(0, maxLength);
}

/** JWT helpers bound to an explicit secret, so tests never need .env. */
export function createTokenManager(secret: string, expiresIn: string) {
  return {
    generateToken(userId: string): string {
      return jwt.sign({ userId }, secret, { expiresIn } as jwt.SignOptions);
    },
    verifyToken(token: string): { userId: string } | null {
      try {
        return jwt.verify(token, secret) as { userId: string };
      } catch {
        return null;
      }
    },
  };
}

/** The two fs operations needed for an atomic replace, injectable for tests. */
export interface AtomicFileOps {
  writeFileSync(path: string, data: string, encoding: "utf-8"): void;
  renameSync(oldPath: string, newPath: string): void;
}

/**
 * Write JSON via temp file + rename. On the same filesystem rename is atomic:
 * readers see either the whole old document or the whole new one, never a
 * truncated write. The caller owns error handling/logging.
 */
export function writeJsonAtomic(
  file: string,
  data: unknown,
  ops: AtomicFileOps = fs,
): void {
  const tmpFile = `${file}.tmp`;
  ops.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  ops.renameSync(tmpFile, file);
}
