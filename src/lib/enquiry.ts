// Contact form rules. The same messages are used by the browser check and the server.

export interface EnquiryInput {
  name: string;
  email: string;
  phone: string;
  event_type: string;
  event_date: string;
  venue: string;
  guests: string;
  package: string;
  addons: string[];
  message: string;
  /** Honeypot: hidden from people, filled in by bots. */
  website: string;
}

export type EnquiryErrors = Partial<Record<keyof EnquiryInput, string>>;

export const MESSAGES = {
  name: "Enter your name.",
  email: "Enter a valid email, like name@example.com.",
  event_type: "Choose an event type.",
  event_date: "Choose your event date.",
  event_date_past: "Choose a date that hasn't passed.",
  venue: "Enter the venue or city.",
  too_long: "This is too long.",
} as const;

const LIMITS = { name: 120, email: 200, phone: 40, event_type: 60, venue: 200, guests: 20, package: 60, message: 3000 } as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const str = (value: FormDataEntryValue | null | undefined) => (typeof value === "string" ? value.trim() : "");

export function readEnquiry(form: FormData): EnquiryInput {
  return {
    name: str(form.get("name")),
    email: str(form.get("email")),
    phone: str(form.get("phone")),
    event_type: str(form.get("event_type")),
    event_date: str(form.get("event_date")),
    venue: str(form.get("venue")),
    guests: str(form.get("guests")),
    package: str(form.get("package")),
    addons: form.getAll("addons").map(str).filter(Boolean).slice(0, 12),
    message: str(form.get("message")),
    website: str(form.get("website")),
  };
}

/** `today` is YYYY-MM-DD in Toronto; dates before it are rejected. */
export function validateEnquiry(input: EnquiryInput, today: string): EnquiryErrors {
  const errors: EnquiryErrors = {};
  if (!input.name) errors.name = MESSAGES.name;
  if (!EMAIL.test(input.email)) errors.email = MESSAGES.email;
  if (!input.event_type) errors.event_type = MESSAGES.event_type;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.event_date) || Number.isNaN(Date.parse(input.event_date))) errors.event_date = MESSAGES.event_date;
  else if (input.event_date < today) errors.event_date = MESSAGES.event_date_past;
  if (!input.venue) errors.venue = MESSAGES.venue;
  for (const [field, max] of Object.entries(LIMITS) as [keyof typeof LIMITS, number][]) {
    if (input[field].length > max) errors[field] = MESSAGES.too_long;
  }
  if (input.addons.some((addon) => addon.length > 80)) errors.addons = MESSAGES.too_long;
  return errors;
}

export function torontoToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** "Sat, Jun 13, 2026" */
export function formatEventDate(isoDate: string): string {
  const date = new Date(`${isoDate}T12:00:00Z`);
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(date);
}
