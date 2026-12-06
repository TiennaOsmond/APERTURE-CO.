// Builds the starting content from the Doop design: downloads Tee's 17 photos,
// makes the three web sizes (macOS `sips`), and writes scripts/.seed/seed.sql.
// Usage: node scripts/seed.mjs   then upload with scripts/seed-upload.sh <--local|--remote>
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const OUT = join(import.meta.dirname, ".seed");
const IMG = join(OUT, "photos");
mkdirSync(IMG, { recursive: true });

// id, Doop asset, category, focal x/y (from the design's object-position), description
const PHOTOS = [
  ["p05", "cD-EaC2kbn", "Graduations", 58, 40, "Two graduates in gowns holding their caps up beside the photo booth"],
  ["p02", "uQSZL3JBom", "Weddings", 55, 32, "A couple laughing under falling confetti at the booth"],
  ["p07", "iLwLbgR-NN", "Prints", 55, 28, "Two guests with a GRAD prop looking at their fresh prints"],
  ["p03", "hGq5IAYKwv", "Corporate", 32, 48, "A group of eight guests posing in front of a gold sequin backdrop"],
  ["p06", "kaN35eTpZ3", "Graduations", 48, 30, "Two guests using the open-air booth in front of a marble backdrop"],
  ["p11", "K3NvnyTdmc", "Prints", 70, 40, "A fan of photo strips held up in front of a couple at their wedding"],
  ["p13", "FqXGdzB5VI", "", 52, 48, "The open-air booth, print stand and marble backdrop set up and ready"],
  ["p01", "7bPiDZuhWn", "Weddings", 62, 42, "A couple tossing petals in front of peach drapery"],
  ["p10", "tEA5_ZgW2G", "Social events", 55, 45, "Two friends posing at the booth in a bright room"],
  ["p14", "eBkkQOmREz", "Prints", 40, 22, "A bride and groom looking at their prints beside the booth"],
  ["p04", "Aw_bI1n-2t", "Social events", 62, 38, "Two guests holding Good Times and Let the fun begin signs"],
  ["p15", "PKfxK6XTKg", "Weddings", 48, 18, "A bride high-fiving a guest in front of a gold sequin curtain"],
  ["p09", "DMV7efbowF", "Weddings", 68, 42, "Bride, groom and two guests smiling toward the booth"],
  ["p08", "nLw8Eq6iWU", "Graduations", 50, 35, "A guest adjusting the booth while her friend poses"],
  ["p16", "68drYxdX_R", "Weddings", 50, 45, "A wedding party posing behind the booth and print stand"],
  ["p12", "h47thfTWQy", "Weddings", 40, 35, "Wedding guests making playful faces at the booth screen"],
  ["p17", "IixafUGsFs", "Prints", 40, 22, "A bride and groom smiling at the prints they just made"],
];

const sql = (value) => (typeof value === "number" ? String(value) : `'${String(value).replace(/'/g, "''")}'`);
const rows = [];
const now = Date.now();

for (const [index, [id, asset, category, fx, fy, alt]] of PHOTOS.entries()) {
  const original = join(IMG, `${id}-original.jpg`);
  if (!existsSync(original)) {
    const response = await fetch(`https://doop.design/a/${asset}.jpg`);
    if (!response.ok) throw new Error(`${asset}: HTTP ${response.status}`);
    writeFileSync(original, Buffer.from(await response.arrayBuffer()));
  }
  // Only ever shrink: never enlarge past the original.
  const source = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", original]).toString();
  const longest = Math.max(Number(source.match(/pixelWidth: (\d+)/)[1]), Number(source.match(/pixelHeight: (\d+)/)[1]));
  const sizes = { full: Math.min(2400, longest), md: Math.min(1200, longest), t: Math.min(480, longest) };
  for (const [suffix, edge] of Object.entries(sizes)) {
    const target = join(IMG, suffix === "full" ? `${id}.jpg` : `${id}-${suffix}.jpg`);
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", suffix === "t" ? "78" : "84", "-Z", String(edge), original, "--out", target], { stdio: "ignore" });
  }
  const dims = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", join(IMG, `${id}.jpg`)]).toString();
  const width = Number(dims.match(/pixelWidth: (\d+)/)[1]);
  const height = Number(dims.match(/pixelHeight: (\d+)/)[1]);
  rows.push(`INSERT INTO photos (id, key_full, key_md, key_thumb, width, height, alt, category, focal_x, focal_y, in_gallery, sort, created_at) VALUES (${[
    id, `photos/${id}.jpg`, `photos/${id}-md.jpg`, `photos/${id}-t.jpg`, width, height, alt, category, fx, fy, 1, index + 1, now,
  ].map(sql).join(", ")});`);
  process.stdout.write(`${id} ${width}×${height}\n`);
}

// Draft prices from the design doc ("Rey's draft, not final"). Tee edits them in the admin.
const PACKAGES = [
  ["pkg_basic", "Basic", "For intimate gatherings and parties.", 899, "3 hours of coverage", "500 print limit", "Open-Air Photo Booth\n500 print limit\nStandard print template\nDigital gallery (48-hour delivery)\nOn-site hospitality-trained attendant\nDelivery & setup within the GTA", ""],
  ["pkg_premium", "Premium", "For weddings and milestone celebrations.", 1199, "4 hours of coverage", "Unlimited prints", "Open-Air Photo Booth\nUnlimited prints\nCustom branded print design\nProps package\nSame-day social sharing\nDigital gallery (24-hour delivery)\nOn-site hospitality-trained attendant\nDelivery & setup within the GTA", "Most popular"],
  ["pkg_elite", "Elite", "For galas, brand activations and full-scale events.", 1499, "5 hours of coverage", "Unlimited prints", "Open-Air Photo Booth\nUnlimited prints\nMultiple fully branded print designs\nCustomized props\nSame-day social sharing\nDigital gallery (24-hour delivery)\nLive Gallery\nUSB keepsake\nEvent coordination support\nOn-site hospitality-trained attendant\nDelivery & setup within the GTA", ""],
];
PACKAGES.forEach(([id, name, tagline, price, coverage, summary, features, badge], i) =>
  rows.push(`INSERT INTO packages (id, name, tagline, price, coverage, summary, features, badge, visible, sort) VALUES (${[id, name, tagline, price, coverage, summary, features, badge, 1, i + 1].map(sql).join(", ")});`));

const ADDONS = [
  ["add_hour", "Extra hour", 150, "Extend your booth time by one hour."],
  ["add_backdrop", "Custom backdrop", 350, "Bespoke printed or fabric backdrop to match your theme."],
  ["add_gif", "GIF & boomerang", 100, "Animated GIFs and boomerangs shared instantly."],
  ["add_slomo", "Slo-mo videos", 150, "Cinematic slow-mo clips for every session."],
  ["add_props", "Customized props", 80, "Curated luxury props tailored to your event theme."],
  ["add_usb", "USB keepsake", 40, "All photos delivered on a branded USB drive."],
];
ADDONS.forEach(([id, name, price, description], i) =>
  rows.push(`INSERT INTO addons (id, name, price, description, visible, sort) VALUES (${[id, name, price, description, 1, i + 1].map(sql).join(", ")});`));

// Questions from the design. Answers come from Tee; unanswered questions stay hidden.
const FAQS = [
  ["faq_lead", "How far in advance should I book?", 1],
  ["faq_area", "What areas do you service?", 1],
  ["faq_space", "How much space does the booth require?", 1],
  ["faq_custom", "Can I customize the print design?", 0],
  ["faq_cancel", "What is your cancellation policy?", 0],
];
FAQS.forEach(([id, question, onHome], i) =>
  rows.push(`INSERT INTO faqs (id, question, answer, on_home, sort) VALUES (${[id, question, "", onHome, i + 1].map(sql).join(", ")});`));

writeFileSync(join(OUT, "seed.sql"), `${rows.join("\n")}\n`);
console.log(`Wrote ${rows.length} rows to scripts/.seed/seed.sql`);
