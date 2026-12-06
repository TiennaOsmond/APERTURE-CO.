import { describe, expect, it } from "vitest";
import { contentReader, FIELDS, GROUPS, lines, paragraphs } from "../src/lib/content";
import { MESSAGES, readEnquiry, validateEnquiry, formatEventDate, torontoToday, type EnquiryInput } from "../src/lib/enquiry";
import { hashPassword, passwordProblem, sameOrigin, verifyPassword } from "../src/lib/auth";

describe("content", () => {
  it("falls back to the design's copy and lets an empty saved value hide an element", () => {
    const c = contentReader({ "home.hero_eyebrow": "Ottawa & beyond", "site.reply_time": "" });
    expect(c("home.hero_eyebrow")).toBe("Ottawa & beyond");
    expect(c("home.hero_title_1")).toBe("Every moment,");
    expect(c("site.reply_time")).toBe("");
    expect(() => c("home.nope")).toThrow("Unknown content key");
  });

  it("has unique keys, and every photo default is one of the seeded photos", () => {
    const keys = GROUPS.flatMap((g) => g.fields.map((f) => f.key));
    expect(new Set(keys).size).toBe(keys.length);
    const seeded = new Set(Array.from({ length: 17 }, (_, i) => `p${String(i + 1).padStart(2, "0")}`));
    for (const field of FIELDS.values()) if (field.type === "photo" && field.default) expect(seeded.has(field.default)).toBe(true);
  });

  it("splits lists and paragraphs, ignoring blank lines", () => {
    expect(lines("Toronto\n\n  Mississauga \n")).toEqual(["Toronto", "Mississauga"]);
    expect(paragraphs("One.\n\nTwo\nstill two.\n\n\n")).toEqual(["One.", "Two\nstill two."]);
  });
});

describe("enquiries", () => {
  const valid: EnquiryInput = { name: "Jordan Lee", email: "jordan@example.com", phone: "", event_type: "Wedding", event_date: "2027-06-12", venue: "Toronto", guests: "150", package: "Premium", addons: ["Extra hour"], message: "", website: "" };

  it("accepts a complete request", () => {
    expect(validateEnquiry(valid, "2026-12-06")).toEqual({});
  });

  it("uses the design's messages for each missing or wrong field", () => {
    const errors = validateEnquiry({ ...valid, name: "", email: "jordan@example", event_type: "", event_date: "", venue: "" }, "2026-12-06");
    expect(errors).toEqual({ name: MESSAGES.name, email: MESSAGES.email, event_type: MESSAGES.event_type, event_date: MESSAGES.event_date, venue: MESSAGES.venue });
  });

  it("rejects past dates and over-long fields", () => {
    expect(validateEnquiry({ ...valid, event_date: "2026-12-05" }, "2026-12-06").event_date).toBe(MESSAGES.event_date_past);
    expect(validateEnquiry({ ...valid, message: "x".repeat(3001) }, "2026-12-06").message).toBe(MESSAGES.too_long);
  });

  it("reads and trims form data, keeping every chosen add-on", () => {
    const form = new FormData();
    form.set("name", "  Jordan  ");
    form.append("addons", "Extra hour");
    form.append("addons", "USB keepsake");
    const input = readEnquiry(form);
    expect(input.name).toBe("Jordan");
    expect(input.addons).toEqual(["Extra hour", "USB keepsake"]);
    expect(input.email).toBe("");
  });

  it("formats dates the way the design does, in Toronto time", () => {
    expect(formatEventDate("2026-06-13")).toBe("Sat, Jun 13, 2026");
    expect(torontoToday(new Date("2026-12-06T03:00:00Z"))).toBe("2026-12-05");
  });
});

describe("owner login", () => {
  it("hashes passwords with a salt and verifies only the right one", async () => {
    const a = await hashPassword("correct horse battery");
    const b = await hashPassword("correct horse battery");
    expect(a).not.toBe(b);
    expect(a.startsWith("pbkdf2$100000$")).toBe(true);
    expect(await verifyPassword("correct horse battery", a)).toBe(true);
    expect(await verifyPassword("correct horse batterY", a)).toBe(false);
    expect(await verifyPassword("anything", "garbage")).toBe(false);
  });

  it("requires 12+ character passwords", () => {
    expect(passwordProblem("short")).toMatch(/12/);
    expect(passwordProblem("long enough pass")).toBeNull();
  });

  it("accepts admin writes only from the site itself", () => {
    const req = (origin?: string) => new Request("https://aperture.example/admin/pages/site", { method: "POST", headers: origin ? { Origin: origin } : {} });
    expect(sameOrigin(req("https://aperture.example"))).toBe(true);
    expect(sameOrigin(req("https://evil.example"))).toBe(false);
    expect(sameOrigin(req())).toBe(false);
  });
});
