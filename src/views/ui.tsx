import type { Child, FC } from "hono/jsx";
import { raw } from "hono/html";
import type { Content } from "../lib/content";
import type { Photo } from "../lib/db";

export type Page = "home" | "packages" | "gallery" | "about" | "contact";
export const NAV: { page: Page; label: string; href: string }[] = [
  { page: "home", label: "Home", href: "/" },
  { page: "packages", label: "Packages", href: "/packages" },
  { page: "gallery", label: "Gallery", href: "/gallery" },
  { page: "about", label: "About", href: "/about" },
  { page: "contact", label: "Contact", href: "/contact" },
];

/** The aperture mark from the logo: two rings and six blades. */
export const Mark: FC<{ size: number; color?: string; stroke?: number }> = ({ size, color = "#B8924A", stroke }) => {
  const c = size / 2;
  const r1 = size * 0.4615;
  const r2 = size * 0.4306;
  const blades = Array.from({ length: 6 }, (_, i) => {
    const a = (i * Math.PI) / 3;
    // Same geometry as the design's mark: each blade runs from the inner ring to a point 0.347 r in, 99.6° on.
    const b = a + 1.739;
    const outer = [c + r2 * Math.cos(a), c + r2 * Math.sin(a)];
    const inner = [c + r2 * 0.347 * Math.cos(b), c + r2 * 0.347 * Math.sin(b)];
    return <line x1={outer[0]!.toFixed(1)} y1={outer[1]!.toFixed(1)} x2={inner[0]!.toFixed(1)} y2={inner[1]!.toFixed(1)} />;
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" stroke={color} stroke-width={stroke ?? Math.max(1.2, size / 26)} aria-hidden="true">
      <circle cx={c} cy={c} r={r1} />
      <circle cx={c} cy={c} r={r2} stroke-width={(stroke ?? Math.max(1.2, size / 26)) / 2} />
      {blades}
    </svg>
  );
};

export const Check: FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg>
);

export const media = (key: string) => `/media/${key}`;

/** A cropped photo filling its box. Missing photos fall back to the logo mark. */
export const Pic: FC<{ photo: Photo | undefined; class?: string; style?: string; sizes?: string; eager?: boolean }> = ({ photo, class: cls, style, sizes = "(max-width: 600px) 100vw, 50vw", eager }) => {
  if (!photo) return <div class={`ph mark ${cls ?? ""}`} style={style}><Mark size={56} /></div>;
  return (
    <div class={`ph ${cls ?? ""}`} style={style}>
      <img
        src={media(photo.key_md)}
        srcset={`${media(photo.key_thumb)} 480w, ${media(photo.key_md)} 1200w, ${media(photo.key_full)} 2400w`}
        sizes={sizes}
        alt={photo.alt}
        style={`object-position:${photo.focal_x}% ${photo.focal_y}%`}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        {...(eager ? { fetchpriority: "high" } : {})}
      />
    </div>
  );
};

export const QuoteBanner: FC<{ c: Content }> = ({ c }) => (
  <section class="dk sec">
    <div class="w quote">
      <div>
        {c("site.quote_eyebrow") ? <p class="eb">{c("site.quote_eyebrow")}</p> : null}
        <h2 style="margin-top:24px">{c("site.quote_title")}</h2>
        <p class="lead" style="margin-top:20px">{c("site.quote_lead")}</p>
      </div>
      <div class="qa">
        <a class="btn g" href="/contact">{c("site.quote_button")}</a>
        {c("site.reply_time") ? <p class="m" style="font-size:14px">{c("site.reply_time")}</p> : null}
      </div>
    </div>
  </section>
);

const instagramUrl = (handle: string) => `https://instagram.com/${handle.replace(/^@/, "")}`;

export const Layout: FC<{ c: Content; page: Page | null; title: string; description?: string; image?: string; children: Child }> = ({ c, page, title, description, image, children }) => {
  const email = c("site.email");
  const phone = c("site.phone");
  const ig = c("site.instagram");
  return (
    <>
      {raw("<!doctype html>")}
      <html lang="en-CA">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{title}</title>
          <meta name="description" content={description ?? c("site.seo_description")} />
          <meta property="og:title" content={title} />
          <meta property="og:description" content={description ?? c("site.seo_description")} />
          <meta property="og:type" content="website" />
          {image ? <meta property="og:image" content={image} /> : null}
          <meta name="theme-color" content="#15130F" />
          <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
          <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&family=Playfair+Display:ital,wght@0,500;0,600;1,400;1,500&display=swap" />
          <link rel="stylesheet" href="/site.css?v=2" />
          <script src="/site.js?v=1" defer></script>
        </head>
        <body>
          <a class="skip" href="#main">Skip to content</a>
          <header class="nav">
            <div class="w">
              <a class="brand" href="/" aria-label="Aperture & Co. home"><Mark size={36} stroke={1.4} /><b>Aperture &amp; Co.</b></a>
              <nav aria-label="Main"><ul>{NAV.map((item) => <li><a href={item.href} {...(item.page === page ? { "aria-current": "page" } : {})}>{item.label}</a></li>)}</ul></nav>
              <a class="btn book" href="/contact">Book now</a>
              <button class="burger" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="menu" data-menu>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18" /></svg>
              </button>
            </div>
          </header>
          <nav class="menu" id="menu" aria-label="Menu">
            {NAV.map((item) => <a href={item.href} {...(item.page === page ? { "aria-current": "page" } : {})}>{item.label}</a>)}
            <a class="btn" href="/contact">Book now</a>
          </nav>
          <main id="main">{children}</main>
          <footer class="foot">
            <div class="w">
              <div class="cols">
                <div>
                  <a class="brand" href="/" style="color:var(--cream)"><Mark size={40} color="#D4B26F" stroke={1.5} /><b>Aperture &amp; Co.</b></a>
                  <p style="margin-top:20px;max-width:360px;color:var(--dkmut)">{c("site.footer_blurb")}</p>
                  {c("site.tagline") ? <p style="margin-top:24px;font:italic 400 16px var(--d);color:var(--goldl)">{c("site.tagline")}</p> : null}
                </div>
                <div>
                  <h4>Navigation</h4>
                  <ul>{NAV.map((item) => <li><a href={item.href}>{item.label}</a></li>)}</ul>
                </div>
                <div>
                  <h4>Get in touch</h4>
                  <ul>
                    {c("site.city") ? <li>{c("site.city")}</li> : null}
                    {email ? <li><a href={`mailto:${email}`}>{email}</a></li> : null}
                    {phone ? <li><a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></li> : null}
                    {ig ? <li><a href={instagramUrl(ig)} rel="noopener" target="_blank">Instagram · @{ig.replace(/^@/, "")}</a></li> : null}
                  </ul>
                  <a class="btn g" href="/contact" style="margin-top:28px">Book an event</a>
                </div>
              </div>
              <div class="bot"><span>© {new Date().getFullYear()} Aperture &amp; Co. All rights reserved.</span><span>{c("site.footer_area")}</span></div>
            </div>
          </footer>
        </body>
      </html>
    </>
  );
};

export { instagramUrl };
export const money = (amount: number) => `$${amount.toLocaleString("en-CA")}`;
