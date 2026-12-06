import { Hono, type Context } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { FIELDS, GROUPS, lines, MAX_LENGTH } from "./lib/content";
import {
  galleryPhotos, listAddons, listFaqs, listPackages, loadContent, loadPhotos, newId,
  type Enquiry, type Env, type Photo,
} from "./lib/db";
import {
  createSession, endSession, hashPassword, ipHash, passwordProblem, recordFailedLogin, sameOrigin, SESSION_COOKIE,
  sessionUser, sha256, tooManyFailedLogins, verifyPassword,
} from "./lib/auth";
import { readEnquiry, torontoToday, validateEnquiry } from "./lib/enquiry";
import { AboutPage, ContactPage, GalleryPage, HomePage, NotFoundPage, PackagesPage, type ContactState } from "./views/pages";
import {
  AccountPage, ADDON_FIELDS, AuthPage, Dashboard, describeAddon, describeFaq, describePackage, EnquiriesPage, EnquiryPage,
  FAQ_FIELDS, GroupEditor, ItemsPage, PACKAGE_FIELDS, PagesIndex, PhotosPage, type ItemField,
} from "./admin/views";

type User = { id: string; email: string };
type App = { Bindings: Env; Variables: { user: User } };
const app = new Hono<App>();

// ── One address: www goes to the bare domain ────────────────────────────────
app.use("*", async (c, next) => {
  const url = new URL(c.req.url);
  if (url.hostname !== "www.apertureandco.ca") return next();
  url.hostname = "apertureandco.ca";
  return c.redirect(url.toString(), 301);
});

// ── Security headers on every response ──────────────────────────────────────
app.use("*", async (c, next) => {
  await next();
  c.header("Content-Security-Policy", [
    "default-src 'self'", "img-src 'self' data: blob:", "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com", "script-src 'self'", "connect-src 'self'", "frame-ancestors 'none'",
    "form-action 'self'", "base-uri 'self'", "object-src 'none'",
  ].join("; "));
  c.header("X-Content-Type-Options", "nosniff");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");
  c.header("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (new URL(c.req.url).protocol === "https:") c.header("Strict-Transport-Security", "max-age=31536000");
});

// ── Photos from R2 ──────────────────────────────────────────────────────────
app.get("/media/:key{photos/[A-Za-z0-9_-]+\\.(?:jpg|webp|png)}", async (c) => {
  // Seed photos are static files and never reach here; uploads come from R2.
  const key = c.req.param("key");
  if (!c.env.MEDIA) return c.notFound();
  const object = await c.env.MEDIA.get(key);
  if (!object) return c.notFound();
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("ETag", object.httpEtag);
  // Keys are unique per upload, so the bytes behind a URL never change.
  headers.set("Cache-Control", "public, max-age=31536000, immutable");
  return new Response(object.body, { headers });
});

// ── Public pages ────────────────────────────────────────────────────────────
const html = (c: Context<App>, node: unknown, status = 200) => {
  c.header("Cache-Control", "public, max-age=0, must-revalidate");
  return c.html(node as string, status as 200);
};

app.get("/", async (c) => {
  const [content, photos, packages, faqs] = await Promise.all([loadContent(c.env.DB), loadPhotos(c.env.DB), listPackages(c.env.DB), listFaqs(c.env.DB, { home: true })]);
  return html(c, <HomePage c={content} photos={photos} packages={packages} faqs={faqs} />);
});
app.get("/packages", async (c) => {
  const [content, photos, packages, addons, faqs] = await Promise.all([loadContent(c.env.DB), loadPhotos(c.env.DB), listPackages(c.env.DB), listAddons(c.env.DB), listFaqs(c.env.DB)]);
  return html(c, <PackagesPage c={content} photos={photos} packages={packages} addons={addons} faqs={faqs} />);
});
app.get("/gallery", async (c) => {
  const [content, photos] = await Promise.all([loadContent(c.env.DB), galleryPhotos(c.env.DB)]);
  return html(c, <GalleryPage c={content} photos={photos} />);
});
app.get("/about", async (c) => {
  const [content, photos] = await Promise.all([loadContent(c.env.DB), loadPhotos(c.env.DB)]);
  return html(c, <AboutPage c={content} photos={photos} />);
});

const contactPage = async (c: Context<App>, state: ContactState, status = 200) => {
  const [content, packages, addons] = await Promise.all([loadContent(c.env.DB), listPackages(c.env.DB), listAddons(c.env.DB)]);
  return html(c, <ContactPage c={content} packages={packages} addons={addons} state={state} today={torontoToday()} />, status);
};
app.get("/contact", (c) => contactPage(c, { values: { package: c.req.query("package") ?? "" }, errors: {} }));
app.post("/contact", async (c) => {
  let input;
  try {
    input = readEnquiry(await c.req.formData());
  } catch {
    return contactPage(c, { values: {}, errors: {}, sendError: true }, 400);
  }
  // Bots fill the hidden field; thank them and keep nothing.
  if (input.website) return contactPage(c, { values: {}, errors: {}, sent: input });
  const errors = validateEnquiry(input, torontoToday());
  if (Object.keys(errors).length) return contactPage(c, { values: input, errors }, 422);
  const ip = await ipHash(c.req.raw);
  const recent = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE ip_hash = ? AND created_at > ?").bind(ip, Date.now() - 3_600_000).first<{ n: number }>();
  if ((recent?.n ?? 0) >= 5) return contactPage(c, { values: input, errors: {}, sendError: true }, 429);
  try {
    await c.env.DB.prepare(`INSERT INTO enquiries (id, created_at, name, email, phone, event_type, event_date, venue, guests, package, addons, message, ip_hash)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(newId("enq"), Date.now(), input.name, input.email, input.phone, input.event_type, input.event_date, input.venue, input.guests, input.package, input.addons.join(", "), input.message, ip)
      .run();
  } catch {
    return contactPage(c, { values: input, errors: {}, sendError: true }, 503);
  }
  return contactPage(c, { values: {}, errors: {}, sent: input });
});

app.get("/robots.txt", (c) => c.text("User-agent: *\nDisallow: /admin\n"));

// ── Admin: sign in and setup ────────────────────────────────────────────────
const SESSION_OPTS = { path: "/", httpOnly: true, secure: true, sameSite: "Strict" as const };
const secureCookies = (c: Context<App>) => new URL(c.req.url).protocol === "https:";

app.get("/admin/login", async (c) => {
  const users = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM users").first<{ n: number }>();
  if (!users?.n) return c.html(<AuthPage title="Not set up yet" intro="The owner account hasn't been created. Use the setup link you were given." action="/admin/login" />, 503);
  return c.html(<AuthPage title="Sign in" intro="Edit the Aperture & Co. website." action="/admin/login" />);
});
app.post("/admin/login", async (c) => {
  if (!sameOrigin(c.req.raw)) return c.text("Forbidden", 403);
  const ip = await ipHash(c.req.raw);
  const form = await c.req.formData();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (await tooManyFailedLogins(c.env.DB, ip)) {
    return c.html(<AuthPage title="Sign in" intro="Edit the Aperture & Co. website." action="/admin/login" email={email} error="Too many attempts. Wait 15 minutes, then try again." />, 429);
  }
  const user = await c.env.DB.prepare("SELECT id, password_hash FROM users WHERE email = ?").bind(email).first<{ id: string; password_hash: string }>();
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    await recordFailedLogin(c.env.DB, ip);
    return c.html(<AuthPage title="Sign in" intro="Edit the Aperture & Co. website." action="/admin/login" email={email} error="That email and password don't match." />, 401);
  }
  const session = await createSession(c.env.DB, user.id);
  setCookie(c, SESSION_COOKIE, session.token, { ...SESSION_OPTS, secure: secureCookies(c), maxAge: session.maxAge });
  return c.redirect("/admin", 303);
});

const setupAllowed = async (c: Context<App>, token: string) => {
  const expected = c.env.SETUP_TOKEN;
  if (!expected || expected.length < 24) return false;
  if ((await sha256(token)) !== (await sha256(expected))) return false;
  const users = await c.env.DB.prepare("SELECT COUNT(*) AS n FROM users").first<{ n: number }>();
  return !users?.n;
};
app.get("/admin/setup", async (c) => {
  const token = c.req.query("token") ?? "";
  if (!(await setupAllowed(c, token))) return c.notFound();
  return c.html(<AuthPage title="Create the owner account" intro="This is the login for editing the website. The setup link stops working once the account exists." action="/admin/setup" setup={{ token }} />);
});
app.post("/admin/setup", async (c) => {
  if (!sameOrigin(c.req.raw)) return c.text("Forbidden", 403);
  const form = await c.req.formData();
  const token = String(form.get("token") ?? "");
  if (!(await setupAllowed(c, token))) return c.notFound();
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const problem = !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "Enter a valid email." : passwordProblem(password);
  if (problem) return c.html(<AuthPage title="Create the owner account" intro="This is the login for editing the website." action="/admin/setup" setup={{ token }} email={email} error={problem} />, 422);
  const id = newId("usr");
  await c.env.DB.prepare("INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)").bind(id, email, await hashPassword(password), Date.now()).run();
  const session = await createSession(c.env.DB, id);
  setCookie(c, SESSION_COOKIE, session.token, { ...SESSION_OPTS, secure: secureCookies(c), maxAge: session.maxAge });
  return c.redirect("/admin?ok=welcome", 303);
});

// ── Admin: everything else needs a session ──────────────────────────────────
app.use("/admin/*", async (c, next) => {
  const path = new URL(c.req.url).pathname;
  if (path === "/admin/login" || path === "/admin/setup") return next();
  c.header("Cache-Control", "no-store");
  c.header("X-Robots-Tag", "noindex");
  const user = await sessionUser(c.env.DB, getCookie(c, SESSION_COOKIE));
  if (!user) return c.req.method === "GET" ? c.redirect("/admin/login", 303) : c.text("Signed out. Sign in again.", 401);
  if (c.req.method !== "GET" && !sameOrigin(c.req.raw)) return c.text("Forbidden", 403);
  c.set("user", user);
  return next();
});
app.get("/admin", async (c) => c.redirect(`/admin/${new URL(c.req.url).search}`, 301));

const NOTICES: Record<string, string> = {
  welcome: "Welcome. Everything on the site can be edited from here.", saved: "Saved. The site shows your changes now.",
  added: "Added.", deleted: "Deleted.", uploaded: "Uploaded.", password: "Password changed.", status: "Status saved.",
};
const notice = (c: Context<App>) => NOTICES[c.req.query("ok") ?? ""];
const newCount = async (db: D1Database) => (await db.prepare("SELECT COUNT(*) AS n FROM enquiries WHERE status = 'new'").first<{ n: number }>())?.n ?? 0;

app.get("/admin/", async (c) => {
  const db = c.env.DB;
  const [n, photos, packages, recent] = await Promise.all([
    newCount(db),
    db.prepare("SELECT COUNT(*) AS n FROM photos").first<{ n: number }>(),
    db.prepare("SELECT COUNT(*) AS n FROM packages").first<{ n: number }>(),
    db.prepare("SELECT * FROM enquiries WHERE status <> 'archived' ORDER BY created_at DESC LIMIT 5").all<Enquiry>(),
  ]);
  return c.html(<Dashboard email={c.var.user.email} counts={{ newEnquiries: n, photos: photos?.n ?? 0, packages: packages?.n ?? 0 }} recent={recent.results} notice={notice(c)} />);
});

app.post("/admin/logout", async (c) => {
  await endSession(c.env.DB, getCookie(c, SESSION_COOKIE));
  deleteCookie(c, SESSION_COOKIE, { path: "/" });
  return c.redirect("/admin/login", 303);
});

// Enquiries
app.get("/admin/enquiries", async (c) => {
  const view = c.req.query("view") === "archived" ? "archived" : "open";
  const rows = await c.env.DB.prepare(`SELECT * FROM enquiries WHERE status ${view === "archived" ? "=" : "<>"} 'archived' ORDER BY created_at DESC LIMIT 500`).all<Enquiry>();
  return c.html(<EnquiriesPage email={c.var.user.email} rows={rows.results} view={view} newEnquiries={await newCount(c.env.DB)} notice={notice(c)} />);
});
app.get("/admin/enquiries/:id", async (c) => {
  const e = await c.env.DB.prepare("SELECT * FROM enquiries WHERE id = ?").bind(c.req.param("id")).first<Enquiry>();
  if (!e) return c.notFound();
  return c.html(<EnquiryPage email={c.var.user.email} e={e} newEnquiries={await newCount(c.env.DB)} notice={notice(c)} />);
});
app.post("/admin/enquiries/:id", async (c) => {
  const status = String((await c.req.formData()).get("status") ?? "");
  if (!["new", "replied", "archived"].includes(status)) return c.text("Bad status", 400);
  await c.env.DB.prepare("UPDATE enquiries SET status = ? WHERE id = ?").bind(status, c.req.param("id")).run();
  return c.redirect(`/admin/enquiries/${c.req.param("id")}?ok=status`, 303);
});
app.post("/admin/enquiries/:id/delete", async (c) => {
  await c.env.DB.prepare("DELETE FROM enquiries WHERE id = ?").bind(c.req.param("id")).run();
  return c.redirect("/admin/enquiries?ok=deleted", 303);
});

// Page text
app.get("/admin/pages", async (c) => c.html(<PagesIndex email={c.var.user.email} newEnquiries={await newCount(c.env.DB)} />));
const storedValues = async (db: D1Database) => Object.fromEntries((await db.prepare("SELECT key, value FROM content").all<{ key: string; value: string }>()).results.map((r) => [r.key, r.value]));
const allPhotos = async (db: D1Database) => (await db.prepare("SELECT * FROM photos ORDER BY sort, created_at").all<Photo>()).results;
app.get("/admin/pages/:group", async (c) => {
  const group = GROUPS.find((g) => g.id === c.req.param("group"));
  if (!group) return c.notFound();
  const [values, photos] = await Promise.all([storedValues(c.env.DB), allPhotos(c.env.DB)]);
  return c.html(<GroupEditor email={c.var.user.email} group={group} values={values} photos={photos} newEnquiries={await newCount(c.env.DB)} notice={notice(c)} />);
});
app.post("/admin/pages/:group", async (c) => {
  const group = GROUPS.find((g) => g.id === c.req.param("group"));
  if (!group) return c.notFound();
  const form = await c.req.formData();
  const photoIds = new Set((await allPhotos(c.env.DB)).map((p) => p.id));
  const now = Date.now();
  const writes = group.fields.flatMap((field) => {
    const raw = form.get(field.key);
    if (raw === null) return [];
    let value = String(raw).replace(/\r\n/g, "\n");
    value = field.type === "text" || field.type === "photo" ? value.trim() : value.replace(/[ \t]+$/gm, "").trim();
    if (value.length > MAX_LENGTH[field.type]) value = value.slice(0, MAX_LENGTH[field.type]);
    if (field.type === "photo" && value && !photoIds.has(value)) return [];
    return [c.env.DB.prepare("INSERT INTO content (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at").bind(field.key, value, now)];
  });
  if (writes.length) await c.env.DB.batch(writes);
  return c.redirect(`/admin/pages/${group.id}?ok=saved`, 303);
});

// Photos
const photoUsage = (values: Record<string, string>) => {
  const usage = new Map<string, string[]>();
  for (const [key, value] of Object.entries(values)) {
    const field = FIELDS.get(key);
    if (field?.type !== "photo" || !value) continue;
    const group = GROUPS.find((g) => g.fields.includes(field))!;
    usage.set(value, [...(usage.get(value) ?? []), `${group.title} › ${field.label}`]);
  }
  // Defaults count too while a field has never been saved.
  for (const field of FIELDS.values()) {
    if (field.type !== "photo" || !field.default || field.key in values) continue;
    const group = GROUPS.find((g) => g.fields.includes(field))!;
    usage.set(field.default, [...(usage.get(field.default) ?? []), `${group.title} › ${field.label}`]);
  }
  return usage;
};
app.get("/admin/photos", async (c) => {
  const [photos, values, content] = await Promise.all([allPhotos(c.env.DB), storedValues(c.env.DB), loadContent(c.env.DB)]);
  const errors: Record<string, string> = { type: "That file isn't a photo we can use. Use JPG, PNG or WebP.", size: "That photo is too large. Keep each file under 15 MB.", none: "Choose at least one photo.", storage: "Photo uploads turn on once photo storage (Cloudflare R2) is enabled for this account. Everything else works now." };
  return c.html(<PhotosPage uploads={Boolean(c.env.MEDIA)} email={c.var.user.email} photos={photos} categories={lines(content("gallery.categories"))} usage={photoUsage(values)} newEnquiries={await newCount(c.env.DB)} notice={notice(c)} error={errors[c.req.query("err") ?? ""]} />);
});

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_UPLOAD = 15 * 1024 * 1024;
/**
 * One photo per request from the admin script: `full`, `md` and `thumb` resized in the
 * browser, plus `width`/`height`. Without the script, plain `files` are stored as-is.
 */
app.post("/admin/photos/upload", async (c) => {
  if (!c.env.MEDIA) return c.req.header("X-Upload") === "fetch" ? c.json({ error: "storage" }, 503) : c.redirect("/admin/photos?err=storage", 303);
  const media = c.env.MEDIA;
  const form = await c.req.formData();
  const variants = ["full", "md", "thumb"].map((name) => form.get(name));
  const fallback = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const jobs: { full: File; md: File; thumb: File; width: number; height: number }[] = [];
  if (variants.every((v) => v instanceof File)) {
    const [full, md, thumb] = variants as File[];
    jobs.push({ full: full!, md: md!, thumb: thumb!, width: Number(form.get("width")) || 2400, height: Number(form.get("height")) || 1600 });
  } else {
    for (const file of fallback) jobs.push({ full: file, md: file, thumb: file, width: 2400, height: 1600 });
  }
  const wantsJson = c.req.header("X-Upload") === "fetch";
  const fail = (err: string) => (wantsJson ? c.json({ error: err }, 400) : c.redirect(`/admin/photos?err=${err}`, 303));
  if (!jobs.length) return fail("none");
  const max = await c.env.DB.prepare("SELECT COALESCE(MAX(sort), 0) AS s FROM photos").first<{ s: number }>();
  let sort = (max?.s ?? 0) + 1;
  for (const job of jobs) {
    for (const file of [job.full, job.md, job.thumb]) {
      if (!IMAGE_TYPES[file.type]) return fail("type");
      if (file.size > MAX_UPLOAD) return fail("size");
    }
    const id = newId("ph");
    const ext = (f: File) => IMAGE_TYPES[f.type]!;
    const keys = { full: `photos/${id}.${ext(job.full)}`, md: `photos/${id}-md.${ext(job.md)}`, thumb: `photos/${id}-t.${ext(job.thumb)}` };
    await Promise.all((["full", "md", "thumb"] as const).map((v) => media.put(keys[v], job[v].stream(), { httpMetadata: { contentType: job[v].type } })));
    const alt = String(form.get("alt") ?? "").slice(0, 300);
    await c.env.DB.prepare("INSERT INTO photos (id, key_full, key_md, key_thumb, width, height, alt, sort, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, keys.full, keys.md, keys.thumb, Math.round(job.width), Math.round(job.height), alt, sort++, Date.now()).run();
  }
  return wantsJson ? c.json({ ok: true }) : c.redirect("/admin/photos?ok=uploaded", 303);
});
app.post("/admin/photos/:id", async (c) => {
  const form = await c.req.formData();
  const clamp = (v: FormDataEntryValue | null) => Math.min(100, Math.max(0, Math.round(Number(v) || 50)));
  await c.env.DB.prepare("UPDATE photos SET alt = ?, caption = ?, category = ?, focal_x = ?, focal_y = ?, in_gallery = ? WHERE id = ?")
    .bind(String(form.get("alt") ?? "").trim().slice(0, 300), String(form.get("caption") ?? "").trim().slice(0, 200), String(form.get("category") ?? "").trim().slice(0, 60),
      clamp(form.get("focal_x")), clamp(form.get("focal_y")), form.get("in_gallery") ? 1 : 0, c.req.param("id")).run();
  return c.redirect(`/admin/photos?ok=saved#${c.req.param("id")}`, 303);
});
app.post("/admin/photos/:id/move", async (c) => {
  await move(c.env.DB, "photos", c.req.param("id"), c.req.query("dir") === "up" ? -1 : 1);
  return c.redirect("/admin/photos", 303);
});
app.post("/admin/photos/:id/delete", async (c) => {
  const photo = await c.env.DB.prepare("SELECT * FROM photos WHERE id = ?").bind(c.req.param("id")).first<Photo>();
  if (!photo) return c.redirect("/admin/photos", 303);
  // Clear every place it was used, including never-saved defaults, then remove it.
  const now = Date.now();
  const photoFields = [...FIELDS.values()].filter((f) => f.type === "photo");
  const values = await storedValues(c.env.DB);
  const clears = photoFields
    .filter((f) => (values[f.key] ?? f.default) === photo.id)
    .map((f) => c.env.DB.prepare("INSERT INTO content (key, value, updated_at) VALUES (?, '', ?) ON CONFLICT(key) DO UPDATE SET value = '', updated_at = excluded.updated_at").bind(f.key, now));
  await c.env.DB.batch([...clears, c.env.DB.prepare("DELETE FROM photos WHERE id = ?").bind(photo.id)]);
  // Seed photos are static files; only uploads live in R2.
  if (c.env.MEDIA && photo.id.startsWith("ph_")) await c.env.MEDIA.delete([photo.key_full, photo.key_md, photo.key_thumb]);
  return c.redirect("/admin/photos?ok=deleted", 303);
});

/** Swap an item's sort position with its neighbour. Table names are fixed in code. */
async function move(db: D1Database, table: "photos" | "packages" | "addons" | "faqs", id: string, dir: -1 | 1) {
  const { results } = await db.prepare(`SELECT id FROM ${table} ORDER BY sort, ${table === "photos" ? "created_at" : "id"}`).all<{ id: string }>();
  const ids = results.map((r) => r.id);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j]!, ids[i]!];
  await db.batch(ids.map((rowId, index) => db.prepare(`UPDATE ${table} SET sort = ? WHERE id = ?`).bind(index + 1, rowId)));
}

// Packages, add-ons and questions
type ItemTable = "packages" | "addons" | "faqs";
const ITEMS: Record<ItemTable, { title: string; intro: string; fields: ItemField[]; describe: (item: never) => string; prefix: string; order: string }> = {
  packages: { title: "Packages", intro: "Packages show on the Home and Packages pages in this order. A package with a badge is highlighted.", fields: PACKAGE_FIELDS, describe: describePackage, prefix: "pkg", order: "sort, name" },
  addons: { title: "Add-ons", intro: "Add-ons show on the Packages page and as choices in the contact form.", fields: ADDON_FIELDS, describe: describeAddon, prefix: "add", order: "sort, name" },
  faqs: { title: "Questions", intro: "Answered questions show on the Packages page. Tick “Also show on the Home page” for the ones that belong there too.", fields: FAQ_FIELDS, describe: describeFaq, prefix: "faq", order: "sort, question" },
};
const readItem = (fields: ItemField[], form: FormData): { values: Record<string, string | number>; error?: string } => {
  const values: Record<string, string | number> = {};
  for (const f of fields) {
    const raw = String(form.get(f.name) ?? "").replace(/\r\n/g, "\n").trim();
    if (f.type === "checkbox") { values[f.name] = form.get(f.name) ? 1 : 0; continue; }
    if (f.required && !raw) return { values, error: `${f.label} is required.` };
    if (f.type === "number") {
      const n = Number(raw.replace(/[$,\s]/g, ""));
      if (!Number.isFinite(n) || n < 0 || n > 1_000_000) return { values, error: `${f.label} must be a whole number.` };
      values[f.name] = Math.round(n);
      continue;
    }
    values[f.name] = raw.slice(0, f.max ?? 2000);
  }
  return { values };
};
for (const table of Object.keys(ITEMS) as ItemTable[]) {
  const spec = ITEMS[table];
  const list = async (db: D1Database) => (await db.prepare(`SELECT * FROM ${table} ORDER BY ${spec.order}`).all()).results as never[];
  const render = async (c: Context<App>, extra: { editing?: Record<string, unknown>; error?: string } = {}, status = 200) => {
    const items = await list(c.env.DB);
    const editId = c.req.query("edit");
    const editing = extra.editing ?? (editId ? (items as { id: string }[]).find((item) => item.id === editId) : undefined);
    return c.html(<ItemsPage email={c.var.user.email} section={table} title={spec.title} intro={spec.intro} items={items} fields={spec.fields} describe={spec.describe as never}
      newEnquiries={await newCount(c.env.DB)} notice={notice(c)} error={extra.error} editing={editing as never} />, status as 200);
  };
  app.get(`/admin/${table}`, (c) => render(c));
  app.post(`/admin/${table}`, async (c) => {
    const { values, error } = readItem(spec.fields, await c.req.formData());
    if (error) return render(c, { editing: values, error }, 422);
    const max = await c.env.DB.prepare(`SELECT COALESCE(MAX(sort), 0) AS s FROM ${table}`).first<{ s: number }>();
    const cols = Object.keys(values);
    await c.env.DB.prepare(`INSERT INTO ${table} (id, sort, ${cols.join(", ")}) VALUES (?, ?, ${cols.map(() => "?").join(", ")})`).bind(newId(spec.prefix), (max?.s ?? 0) + 1, ...Object.values(values)).run();
    return c.redirect(`/admin/${table}?ok=added`, 303);
  });
  app.post(`/admin/${table}/:id`, async (c) => {
    const { values, error } = readItem(spec.fields, await c.req.formData());
    if (error) return render(c, { editing: { ...values, id: c.req.param("id") }, error }, 422);
    const cols = Object.keys(values);
    await c.env.DB.prepare(`UPDATE ${table} SET ${cols.map((col) => `${col} = ?`).join(", ")} WHERE id = ?`).bind(...Object.values(values), c.req.param("id")).run();
    return c.redirect(`/admin/${table}?ok=saved`, 303);
  });
  app.post(`/admin/${table}/:id/move`, async (c) => {
    await move(c.env.DB, table, c.req.param("id"), c.req.query("dir") === "up" ? -1 : 1);
    return c.redirect(`/admin/${table}`, 303);
  });
  app.post(`/admin/${table}/:id/delete`, async (c) => {
    await c.env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(c.req.param("id")).run();
    return c.redirect(`/admin/${table}?ok=deleted`, 303);
  });
}

// Account
app.get("/admin/account", async (c) => c.html(<AccountPage email={c.var.user.email} newEnquiries={await newCount(c.env.DB)} notice={notice(c)} />));
app.post("/admin/account", async (c) => {
  const form = await c.req.formData();
  const row = await c.env.DB.prepare("SELECT password_hash FROM users WHERE id = ?").bind(c.var.user.id).first<{ password_hash: string }>();
  const fail = async (error: string) => c.html(<AccountPage email={c.var.user.email} newEnquiries={await newCount(c.env.DB)} error={error} />, 422);
  if (!row || !(await verifyPassword(String(form.get("current") ?? ""), row.password_hash))) return fail("Your current password isn't right.");
  const next = String(form.get("next") ?? "");
  const problem = passwordProblem(next);
  if (problem) return fail(problem);
  // A new password signs out every other device.
  await c.env.DB.batch([
    c.env.DB.prepare("UPDATE users SET password_hash = ? WHERE id = ?").bind(await hashPassword(next), c.var.user.id),
    c.env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(c.var.user.id),
  ]);
  const session = await createSession(c.env.DB, c.var.user.id);
  setCookie(c, SESSION_COOKIE, session.token, { ...SESSION_OPTS, secure: secureCookies(c), maxAge: session.maxAge });
  return c.redirect("/admin/account?ok=password", 303);
});

app.notFound(async (c) => {
  if (new URL(c.req.url).pathname.startsWith("/admin")) return c.text("Not found", 404);
  return c.html(<NotFoundPage c={await loadContent(c.env.DB)} />, 404);
});
app.onError((err, c) => {
  console.error(err);
  return c.text("Something went wrong. Please try again.", 500);
});

export default app;
