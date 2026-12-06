// Owner login: PBKDF2-SHA256 password hashes, opaque session tokens stored only
// as SHA-256 digests, failed-login throttling per IP, and same-origin checks.

const ITERATIONS = 100_000; // the Workers runtime maximum for PBKDF2
const SESSION_DAYS = 30;
export const SESSION_COOKIE = "ac_session";
export const MAX_FAILED_LOGINS = 8; // per IP per 15 minutes

const enc = new TextEncoder();
const toHex = (bytes: ArrayBuffer | Uint8Array) => [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (hex: string): Uint8Array<ArrayBuffer> => new Uint8Array(hex.match(/../g)?.map((pair) => parseInt(pair, 16)) ?? []);

async function pbkdf2(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

/** "pbkdf2$<iterations>$<salt hex>$<hash hex>" */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITERATIONS}$${toHex(salt)}$${toHex(await pbkdf2(password, salt, ITERATIONS))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, iterations, salt, hash] = stored.split("$");
  if (scheme !== "pbkdf2" || !iterations || !salt || !hash) return false;
  const actual = await pbkdf2(password, fromHex(salt), Number(iterations));
  const expected = fromHex(hash);
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i]! ^ expected[i]!;
  return diff === 0;
}

export async function sha256(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", enc.encode(value)));
}

export function passwordProblem(password: string): string | null {
  if (password.length < 12) return "Use at least 12 characters.";
  if (password.length > 200) return "Use at most 200 characters.";
  return null;
}

export async function createSession(db: D1Database, userId: string): Promise<{ token: string; maxAge: number }> {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  const maxAge = SESSION_DAYS * 86_400;
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(Date.now()),
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)").bind(await sha256(token), userId, Date.now() + maxAge * 1000),
  ]);
  return { token, maxAge };
}

export async function sessionUser(db: D1Database, token: string | undefined): Promise<{ id: string; email: string } | null> {
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return null;
  return db.prepare("SELECT users.id, users.email FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token_hash = ? AND sessions.expires_at > ?")
    .bind(await sha256(token), Date.now()).first<{ id: string; email: string }>();
}

export async function endSession(db: D1Database, token: string | undefined): Promise<void> {
  if (token) await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}

export async function tooManyFailedLogins(db: D1Database, ipHash: string): Promise<boolean> {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM login_attempts WHERE ip_hash = ? AND at > ?").bind(ipHash, Date.now() - 15 * 60_000).first<{ n: number }>();
  return (row?.n ?? 0) >= MAX_FAILED_LOGINS;
}

export async function recordFailedLogin(db: D1Database, ipHash: string): Promise<void> {
  await db.batch([
    db.prepare("DELETE FROM login_attempts WHERE at < ?").bind(Date.now() - 86_400_000),
    db.prepare("INSERT INTO login_attempts (ip_hash, at) VALUES (?, ?)").bind(ipHash, Date.now()),
  ]);
}

/** Admin writes must come from this site: browsers send Origin on POST. */
export function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("Origin");
  return origin !== null && origin === new URL(request.url).origin;
}

/** Hashed so the database never stores raw IP addresses. */
export async function ipHash(request: Request): Promise<string> {
  return (await sha256(`aperture:${request.headers.get("CF-Connecting-IP") ?? "local"}`)).slice(0, 32);
}
