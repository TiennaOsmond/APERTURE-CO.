// Every piece of editable page copy. The admin builds its forms from this list,
// and pages read values through `get`, falling back to these defaults.
// Defaults are the design's copy (Doop canvas AtzBDn_l_c). An empty value hides
// the element it feeds, so nothing on the site ever shows a placeholder.

export type FieldType = "text" | "textarea" | "photo" | "lines";

export interface Field {
  key: string;
  label: string;
  type: FieldType;
  default: string;
  hint?: string;
}

export interface Group {
  id: string;
  title: string;
  description: string;
  fields: Field[];
}

const t = (key: string, label: string, value: string, hint?: string): Field => ({ key, label, type: "text", default: value, hint });
const ta = (key: string, label: string, value: string, hint?: string): Field => ({ key, label, type: "textarea", default: value, hint });
const ph = (key: string, label: string, photoId: string, hint?: string): Field => ({ key, label, type: "photo", default: photoId, hint });
const ln = (key: string, label: string, value: string, hint?: string): Field => ({ key, label, type: "lines", default: value, hint });

export const GROUPS: Group[] = [
  {
    id: "site",
    title: "Business details",
    description: "Contact details, footer and the quote banner shown at the bottom of most pages.",
    fields: [
      t("site.email", "Email", "", "Shown on Contact and in the footer. Leave empty to hide."),
      t("site.phone", "Phone", "", "Leave empty to hide."),
      t("site.instagram", "Instagram handle", "", "Without the @, e.g. aperture.co"),
      t("site.city", "City", "Toronto, Ontario"),
      t("site.based_in", "Based in (Contact page)", "Toronto, Ontario · serving the GTA"),
      t("site.tagline", "Tagline", "The art of being remembered."),
      ta("site.footer_blurb", "Footer description", "Premium photo booth experiences for weddings, corporate events, and celebrations across Toronto & the GTA."),
      t("site.footer_area", "Footer area line", "Serving Toronto & the GTA"),
      t("site.quote_eyebrow", "Quote banner · eyebrow", "Custom quote"),
      t("site.quote_title", "Quote banner · heading", "Not sure which package is right for you?"),
      ta("site.quote_lead", "Quote banner · text", "Tell us about your event and we'll recommend the perfect setup. No pressure, just honest advice."),
      t("site.quote_button", "Quote banner · button", "Get a custom quote"),
      t("site.reply_time", "Reply time", "Replies within one business day", "Leave empty to hide."),
      ta("site.seo_description", "Search description", "Premium open-air photo booth experiences for weddings, corporate events and celebrations across Toronto and the GTA."),
    ],
  },
  {
    id: "home",
    title: "Home page",
    description: "Hero, highlights, services, how it works, and the section headings.",
    fields: [
      t("home.hero_eyebrow", "Hero · eyebrow", "Toronto & the GTA"),
      t("home.hero_title_1", "Hero · heading, first line", "Every moment,"),
      t("home.hero_title_em", "Hero · heading, gold italic word", "perfectly"),
      t("home.hero_title_2", "Hero · heading, after the italic word", "captured."),
      ta("home.hero_lead", "Hero · text", "Premium open-air photo booth experiences for weddings, corporate events and celebrations. Seamless service. Unforgettable memories."),
      ph("home.hero_photo", "Hero · photo", "p01"),
      t("home.stat1_value", "Highlight 1 · value", "Toronto & GTA"),
      t("home.stat1_label", "Highlight 1 · label", "Delivery & setup included"),
      t("home.stat2_value", "Highlight 2 · value", "Unlimited"),
      t("home.stat2_label", "Highlight 2 · label", "Prints on Premium & Elite"),
      t("home.stat3_value", "Highlight 3 · value", "On-site"),
      t("home.stat3_label", "Highlight 3 · label", "Hospitality-trained attendant"),
      t("home.stat4_value", "Highlight 4 · value", "", "e.g. 250+. Leave empty to hide this highlight."),
      t("home.stat4_label", "Highlight 4 · label", "Events completed"),
      t("home.services_eyebrow", "Services · eyebrow", "What we do"),
      t("home.services_title", "Services · heading", "An experience for every occasion"),
      t("home.card1_title", "Service 1 · title", "Weddings", "Leave a title empty to hide that card."),
      ta("home.card1_text", "Service 1 · text", "Elevate your reception with a bespoke booth experience your guests will talk about for years. Custom prints, elegant backdrops, and flawless execution."),
      ph("home.card1_photo", "Service 1 · photo", "p02"),
      t("home.card2_title", "Service 2 · title", "Corporate"),
      ta("home.card2_text", "Service 2 · text", "Brand activations, galas, and company events deserve a premium touch. We deliver on-brand experiences that impress clients and energize teams."),
      ph("home.card2_photo", "Service 2 · photo", "p03"),
      t("home.card3_title", "Service 3 · title", "Social events"),
      ta("home.card3_text", "Service 3 · text", "Birthdays, milestones, and celebrations of every kind. We bring the energy, the props, and the prints that make every party unforgettable."),
      ph("home.card3_photo", "Service 3 · photo", "p04"),
      t("home.card4_title", "Service 4 · title", "Graduations"),
      ta("home.card4_text", "Service 4 · text", "Convocation days and after-parties, captured with the same care as a wedding reception."),
      ph("home.card4_photo", "Service 4 · photo", "p05"),
      t("home.how_eyebrow", "How it works · eyebrow", "How it works"),
      t("home.how_title", "How it works · heading", "From inquiry to last print"),
      t("home.step1_title", "Step 1 · title", "Tell us about your event"),
      ta("home.step1_text", "Step 1 · text", "Share your date, venue and guest count through the quote form."),
      t("home.step2_title", "Step 2 · title", "Choose your package"),
      ta("home.step2_text", "Step 2 · text", "Pick Basic, Premium or Elite and add any extras you want."),
      t("home.step3_title", "Step 3 · title", "We design your prints"),
      ta("home.step3_text", "Step 3 · text", "Print layouts are matched to your event's theme or brand. Custom branded designs come with Premium and Elite."),
      t("home.step4_title", "Step 4 · title", "We arrive, set up and host"),
      ta("home.step4_text", "Step 4 · text", "A hospitality-trained attendant runs the booth so you can enjoy your event."),
      ph("home.how_photo1", "How it works · photo 1", "p06"),
      ph("home.how_photo2", "How it works · photo 2", "p07"),
      ph("home.how_photo3", "How it works · photo 3", "p08"),
      t("home.packages_eyebrow", "Packages · eyebrow", "Packages"),
      t("home.packages_title", "Packages · heading", "Clear pricing, no surprises"),
      ta("home.packages_note", "Packages · note", "Starting prices. Add-ons such as custom backdrops and slo-mo video available on any package."),
      t("home.gallery_eyebrow", "Gallery preview · eyebrow", "Gallery"),
      t("home.gallery_title", "Gallery preview · heading", "Moments worth keeping"),
      ph("home.gallery_photo1", "Gallery preview · large photo", "p09"),
      ph("home.gallery_photo2", "Gallery preview · photo 2", "p10"),
      ph("home.gallery_photo3", "Gallery preview · photo 3", "p11"),
      ph("home.gallery_photo4", "Gallery preview · photo 4", "p07"),
      ph("home.gallery_photo5", "Gallery preview · photo 5", "p12"),
      t("home.faq_eyebrow", "Questions · eyebrow", "Common questions"),
      t("home.faq_title", "Questions · heading", "Good to know"),
    ],
  },
  {
    id: "packages",
    title: "Packages page",
    description: "Headings and notes around the packages, add-ons and questions. Prices live under Packages and Add-ons.",
    fields: [
      t("packages.eyebrow", "Eyebrow", "Packages & pricing"),
      t("packages.title", "Heading", "Transparent pricing, exceptional experiences"),
      ta("packages.lead", "Intro", "Every package includes delivery and setup within the GTA, a hospitality-trained attendant, and printed photos at your event. No hidden fees."),
      ph("packages.setup_photo", "Setup photo", "p13"),
      t("packages.setup_caption", "Setup photo caption", "The open-air booth, print stand and backdrop, set up and ready."),
      t("packages.price_note", "Note under the packages", "Prices shown are starting rates in CAD. Travel outside the GTA quoted separately."),
      t("packages.addons_eyebrow", "Add-ons · eyebrow", "Add-ons"),
      t("packages.addons_title", "Add-ons · heading", "Enhance your experience"),
      t("packages.addons_lead", "Add-ons · text", "Customize any package with our à la carte add-ons."),
      t("packages.faq_eyebrow", "Questions · eyebrow", "Common questions"),
      t("packages.faq_title", "Questions · heading", "Before you book"),
    ],
  },
  {
    id: "gallery",
    title: "Gallery page",
    description: "Heading, intro and the filter categories. Photos are managed under Photos.",
    fields: [
      t("gallery.eyebrow", "Eyebrow", "Gallery"),
      t("gallery.title", "Heading", "Moments worth keeping"),
      ta("gallery.lead", "Intro", "A look at the booth, the prints and the moments guests take home."),
      ln("gallery.categories", "Filter categories", "Weddings\nCorporate\nSocial events\nGraduations\nPrints", "One per line. Each photo can be put in one category."),
      t("gallery.lightbox_button", "Lightbox button", "Plan an event like this"),
    ],
  },
  {
    id: "about",
    title: "About page",
    description: "Your story, what makes you different and where you work.",
    fields: [
      t("about.eyebrow", "Hero · eyebrow", "About us"),
      t("about.title", "Hero · heading", "The art of being remembered."),
      ta("about.intro", "Hero · intro", "", "One or two sentences on who Aperture & Co. is. Leave empty to hide."),
      ph("about.hero_photo", "Hero · photo", "p13"),
      t("about.story_eyebrow", "Story · eyebrow", "Our story"),
      t("about.story_title", "Story · heading", "How it started"),
      ta("about.story", "Story · paragraphs", "", "Separate paragraphs with a blank line. Leave empty to hide the story section."),
      ta("about.quote", "Story · pull quote", "", "In your own words. Leave empty to hide."),
      t("about.quote_name", "Story · name and title", ""),
      t("about.diff_eyebrow", "Different · eyebrow", "What makes us different"),
      t("about.diff_title", "Different · heading", "Thoughtful from setup to send-off"),
      t("about.diff1_title", "Point 1 · title", "Hospitality first"),
      ta("about.diff1_text", "Point 1 · text", "Every booth is run by an on-site, hospitality-trained attendant who looks after your guests from first photo to last print."),
      t("about.diff2_title", "Point 2 · title", "Open-air design"),
      ta("about.diff2_text", "Point 2 · text", "Our open-air booth fits more guests in each shot and keeps the moment part of the room."),
      t("about.diff3_title", "Point 3 · title", "Designed to match"),
      ta("about.diff3_text", "Point 3 · text", "Print layouts are matched to your theme, wedding stationery or brand, so the keepsake feels like part of the event."),
      t("about.area_eyebrow", "Service area · eyebrow", "Service area"),
      t("about.area_title", "Service area · heading", "Toronto & the Greater Toronto Area"),
      ta("about.area_lead", "Service area · text", "Delivery and setup are included across the GTA. Planning something further out? Ask us for a travel quote."),
      ln("about.area_cities", "Service area · cities", "Toronto\nMississauga\nBrampton\nVaughan\nMarkham\nOakville", "One per line."),
      ph("about.area_photo", "Service area · image", "", "Optional, e.g. a map. Leave empty to show the logo mark."),
    ],
  },
  {
    id: "contact",
    title: "Contact page",
    description: "Heading, intro and the choices in the enquiry form.",
    fields: [
      t("contact.eyebrow", "Eyebrow", "Contact"),
      t("contact.title", "Heading", "Let's plan your event."),
      ta("contact.lead", "Intro", "Tell us a little about your day and we'll recommend the right package with a clear quote."),
      ln("contact.event_types", "Event types in the form", "Wedding\nCorporate\nSocial event\nGraduation\nOther", "One per line."),
      t("contact.privacy", "Note under the form", "* Required. We'll only use your details to reply about your event."),
    ],
  },
];

export const FIELDS: Map<string, Field> = new Map(GROUPS.flatMap((group) => group.fields.map((field) => [field.key, field])));

export type Content = (key: string) => string;

/** Reads content with defaults. Unknown keys throw, so a typo in a page fails loudly in tests. */
export function contentReader(stored: Record<string, string>): Content {
  return (key) => {
    const field = FIELDS.get(key);
    if (!field) throw new Error(`Unknown content key: ${key}`);
    return stored[key] ?? field.default;
  };
}

export const lines = (value: string): string[] => value.split("\n").map((line) => line.trim()).filter(Boolean);
export const paragraphs = (value: string): string[] => value.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

export const MAX_LENGTH: Record<FieldType, number> = { text: 200, textarea: 4000, photo: 40, lines: 2000 };
