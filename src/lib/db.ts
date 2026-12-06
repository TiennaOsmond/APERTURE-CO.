import { contentReader, type Content } from "./content";

export interface Env {
  DB: D1Database;
  /** Uploaded photos. Missing until R2 is enabled; the seed photos ship as static files. */
  MEDIA?: R2Bucket;
  ASSETS: Fetcher;
  /** One-time link secret for creating the owner account. */
  SETUP_TOKEN?: string;
}

export interface Photo {
  id: string;
  key_full: string;
  key_md: string;
  key_thumb: string;
  width: number;
  height: number;
  alt: string;
  caption: string;
  category: string;
  focal_x: number;
  focal_y: number;
  in_gallery: number;
  sort: number;
  created_at: number;
}

export interface Package {
  id: string;
  name: string;
  tagline: string;
  price: number;
  coverage: string;
  summary: string;
  features: string;
  badge: string;
  visible: number;
  sort: number;
}

export interface Addon {
  id: string;
  name: string;
  price: number;
  description: string;
  visible: number;
  sort: number;
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  on_home: number;
  sort: number;
}

export interface Enquiry {
  id: string;
  created_at: number;
  name: string;
  email: string;
  phone: string;
  event_type: string;
  event_date: string;
  venue: string;
  guests: string;
  package: string;
  addons: string;
  message: string;
  status: "new" | "replied" | "archived";
}

export async function loadContent(db: D1Database): Promise<Content> {
  const { results } = await db.prepare("SELECT key, value FROM content").all<{ key: string; value: string }>();
  return contentReader(Object.fromEntries(results.map((row) => [row.key, row.value])));
}

export async function loadPhotos(db: D1Database): Promise<Map<string, Photo>> {
  const { results } = await db.prepare("SELECT * FROM photos ORDER BY sort, created_at").all<Photo>();
  return new Map(results.map((photo) => [photo.id, photo]));
}

export async function galleryPhotos(db: D1Database): Promise<Photo[]> {
  const { results } = await db.prepare("SELECT * FROM photos WHERE in_gallery = 1 ORDER BY sort, created_at").all<Photo>();
  return results;
}

export async function listPackages(db: D1Database, all = false): Promise<Package[]> {
  const { results } = await db.prepare(`SELECT * FROM packages ${all ? "" : "WHERE visible = 1"} ORDER BY sort, name`).all<Package>();
  return results;
}

export async function listAddons(db: D1Database, all = false): Promise<Addon[]> {
  const { results } = await db.prepare(`SELECT * FROM addons ${all ? "" : "WHERE visible = 1"} ORDER BY sort, name`).all<Addon>();
  return results;
}

/** Public pages only show answered questions. */
export async function listFaqs(db: D1Database, { all = false, home = false } = {}): Promise<Faq[]> {
  const where = all ? "" : `WHERE answer <> ''${home ? " AND on_home = 1" : ""}`;
  const { results } = await db.prepare(`SELECT * FROM faqs ${where} ORDER BY sort, question`).all<Faq>();
  return results;
}

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
