import type { Child, FC } from "hono/jsx";
import { raw } from "hono/html";
import { GROUPS, lines, MAX_LENGTH, type Field, type Group } from "../lib/content";
import type { Addon, Enquiry, Faq, Package, Photo } from "../lib/db";
import { formatEventDate } from "../lib/enquiry";
import { Mark, media, money } from "../views/ui";

type Section = "dashboard" | "enquiries" | "pages" | "photos" | "packages" | "addons" | "faqs" | "account";
const SECTIONS: { id: Section; label: string; href: string }[] = [
  { id: "dashboard", label: "Overview", href: "/admin" },
  { id: "enquiries", label: "Enquiries", href: "/admin/enquiries" },
  { id: "pages", label: "Page text", href: "/admin/pages" },
  { id: "photos", label: "Photos", href: "/admin/photos" },
  { id: "packages", label: "Packages", href: "/admin/packages" },
  { id: "addons", label: "Add-ons", href: "/admin/addons" },
  { id: "faqs", label: "Questions", href: "/admin/faqs" },
  { id: "account", label: "Account", href: "/admin/account" },
];

const Head: FC<{ title: string }> = ({ title }) => (
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="robots" content="noindex" />
    <title>{title} · Aperture & Co. admin</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,600&family=Playfair+Display:wght@500&display=swap" />
    <link rel="stylesheet" href="/admin.css?v=1" />
    <script src="/admin.js?v=1" defer></script>
  </head>
);

export const Notice: FC<{ notice?: string; error?: string }> = ({ notice, error }) => (
  <div role="status" aria-live="polite">
    {error ? <p class="flash err">{error}</p> : notice ? <p class="flash ok">{notice}</p> : null}
  </div>
);

export const Shell: FC<{ title: string; section: Section; email: string; newEnquiries?: number; notice?: string; error?: string; actions?: Child; children: Child }> = ({ title, section, email, newEnquiries = 0, notice, error, actions, children }) => (
  <>
    {raw("<!doctype html>")}
    <html lang="en-CA">
      <Head title={title} />
      <body class="admin">
        <aside class="side">
          <a class="brand" href="/admin"><Mark size={28} /><span>Aperture &amp; Co.<small>Site editor</small></span></a>
          <nav aria-label="Admin">
            {SECTIONS.map((s) => (
              <a href={s.href} {...(s.id === section ? { "aria-current": "page" } : {})}>
                {s.label}{s.id === "enquiries" && newEnquiries > 0 ? <b class="count" aria-label={`${newEnquiries} new`}>{newEnquiries}</b> : null}
              </a>
            ))}
          </nav>
          <div class="who">
            <a href="/" target="_blank" rel="noopener">View site ↗</a>
            <span title={email}>{email}</span>
            <form method="post" action="/admin/logout"><button type="submit" class="linkish">Sign out</button></form>
          </div>
        </aside>
        <main class="body">
          <div class="top"><h1>{title}</h1>{actions ? <div class="acts">{actions}</div> : null}</div>
          <Notice notice={notice} error={error} />
          {children}
        </main>
      </body>
    </html>
  </>
);

export const AuthPage: FC<{ title: string; intro: string; action: string; error?: string; setup?: { token: string }; email?: string }> = ({ title, intro, action, error, setup, email }) => (
  <>
    {raw("<!doctype html>")}
    <html lang="en-CA">
      <Head title={title} />
      <body class="auth">
        <form class="card" method="post" action={action}>
          <Mark size={44} />
          <h1>{title}</h1>
          <p class="m">{intro}</p>
          {error ? <p class="flash err" role="alert">{error}</p> : null}
          {setup ? <input type="hidden" name="token" value={setup.token} /> : null}
          <label>Email<input class="in" name="email" type="email" autocomplete="username" required value={email ?? ""} /></label>
          <label>Password{setup ? <small> · at least 12 characters</small> : null}<input class="in" name="password" type="password" autocomplete={setup ? "new-password" : "current-password"} required minlength={setup ? 12 : undefined} /></label>
          <button class="btn" type="submit">{setup ? "Create account" : "Sign in"}</button>
        </form>
      </body>
    </html>
  </>
);

export const Dashboard: FC<{ email: string; counts: { newEnquiries: number; photos: number; packages: number }; recent: Enquiry[]; notice?: string }> = ({ email, counts, recent, notice }) => (
  <Shell title="Overview" section="dashboard" email={email} newEnquiries={counts.newEnquiries} notice={notice}>
    <div class="tiles">
      <a class="tile" href="/admin/enquiries"><b>{counts.newEnquiries}</b><span>New {counts.newEnquiries === 1 ? "enquiry" : "enquiries"}</span></a>
      <a class="tile" href="/admin/photos"><b>{counts.photos}</b><span>Photos</span></a>
      <a class="tile" href="/admin/packages"><b>{counts.packages}</b><span>Packages</span></a>
    </div>
    <h2>Latest enquiries</h2>
    {recent.length ? <EnquiryTable rows={recent} /> : <p class="empty">No enquiries yet. They appear here as soon as someone sends the contact form.</p>}
    <h2>Edit the site</h2>
    <ul class="links">
      {GROUPS.map((g) => <li><a href={`/admin/pages/${g.id}`}><b>{g.title}</b><span>{g.description}</span></a></li>)}
    </ul>
  </Shell>
);

const STATUS: Record<Enquiry["status"], string> = { new: "New", replied: "Replied", archived: "Archived" };
const when = (ms: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(ms));

const EnquiryTable: FC<{ rows: Enquiry[] }> = ({ rows }) => (
  <div class="table-wrap">
    <table>
      <thead><tr><th>Received</th><th>Name</th><th>Event</th><th>Date</th><th>Status</th></tr></thead>
      <tbody>
        {rows.map((e) => (
          <tr class={e.status === "new" ? "is-new" : ""}>
            <td>{when(e.created_at)}</td>
            <td><a href={`/admin/enquiries/${e.id}`}>{e.name}</a></td>
            <td>{e.event_type}</td>
            <td>{formatEventDate(e.event_date)}</td>
            <td><span class={`chip ${e.status}`}>{STATUS[e.status]}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const EnquiriesPage: FC<{ email: string; rows: Enquiry[]; view: "open" | "archived"; newEnquiries: number; notice?: string }> = ({ email, rows, view, newEnquiries, notice }) => (
  <Shell title="Enquiries" section="enquiries" email={email} newEnquiries={newEnquiries} notice={notice}>
    <div class="tabs" role="tablist">
      <a role="tab" href="/admin/enquiries" aria-selected={view === "open" ? "true" : "false"}>Inbox</a>
      <a role="tab" href="/admin/enquiries?view=archived" aria-selected={view === "archived" ? "true" : "false"}>Archived</a>
    </div>
    {rows.length ? <EnquiryTable rows={rows} /> : <p class="empty">{view === "open" ? "No enquiries waiting." : "Nothing archived."}</p>}
  </Shell>
);

export const EnquiryPage: FC<{ email: string; e: Enquiry; newEnquiries: number; notice?: string }> = ({ email, e, newEnquiries, notice }) => {
  const subject = encodeURIComponent(`Your ${e.event_type.toLowerCase()} on ${formatEventDate(e.event_date)}`);
  return (
    <Shell title={e.name} section="enquiries" email={email} newEnquiries={newEnquiries} notice={notice}
      actions={<a class="btn" href={`mailto:${e.email}?subject=${subject}`}>Reply by email</a>}>
      <p class="crumbs"><a href="/admin/enquiries">Enquiries</a> › {e.name}</p>
      <dl class="facts">
        <div><dt>Received</dt><dd>{when(e.created_at)}</dd></div>
        <div><dt>Email</dt><dd><a href={`mailto:${e.email}`}>{e.email}</a></dd></div>
        {e.phone ? <div><dt>Phone</dt><dd><a href={`tel:${e.phone.replace(/[^\d+]/g, "")}`}>{e.phone}</a></dd></div> : null}
        <div><dt>Event</dt><dd>{e.event_type}</dd></div>
        <div><dt>Date</dt><dd>{formatEventDate(e.event_date)}</dd></div>
        <div><dt>Venue or city</dt><dd>{e.venue}</dd></div>
        {e.guests ? <div><dt>Guests</dt><dd>{e.guests}</dd></div> : null}
        {e.package ? <div><dt>Package</dt><dd>{e.package}</dd></div> : null}
        {e.addons ? <div><dt>Add-ons</dt><dd>{e.addons}</dd></div> : null}
      </dl>
      {e.message ? <><h2>Their message</h2><p class="message">{e.message}</p></> : null}
      <form method="post" action={`/admin/enquiries/${e.id}`} class="row-form">
        <label>Status
          <select class="in" name="status">{(Object.keys(STATUS) as Enquiry["status"][]).map((s) => <option value={s} {...(s === e.status ? { selected: true } : {})}>{STATUS[s]}</option>)}</select>
        </label>
        <button class="btn o" type="submit">Save status</button>
      </form>
      <form method="post" action={`/admin/enquiries/${e.id}/delete`} data-confirm={`Delete the enquiry from ${e.name}? This can't be undone.`}>
        <button class="btn danger" type="submit">Delete enquiry</button>
      </form>
    </Shell>
  );
};

export const PagesIndex: FC<{ email: string; newEnquiries: number }> = ({ email, newEnquiries }) => (
  <Shell title="Page text" section="pages" email={email} newEnquiries={newEnquiries}>
    <p class="intro">Every heading, paragraph and photo on the site. Changes go live as soon as you save.</p>
    <ul class="links">{GROUPS.map((g) => <li><a href={`/admin/pages/${g.id}`}><b>{g.title}</b><span>{g.description}</span></a></li>)}</ul>
  </Shell>
);

const PhotoPicker: FC<{ field: Field; value: string; photos: Photo[] }> = ({ field, value, photos }) => (
  <fieldset class="picker">
    <legend>{field.label}</legend>
    {field.hint ? <p class="hint">{field.hint}</p> : null}
    <div class="grid-pick">
      <label class="none"><input type="radio" name={field.key} value="" {...(!value ? { checked: true } : {})} /><span>None</span></label>
      {photos.map((p) => (
        <label><input type="radio" name={field.key} value={p.id} {...(value === p.id ? { checked: true } : {})} /><img src={media(p.key_thumb)} alt={p.alt || "Photo"} loading="lazy" /></label>
      ))}
    </div>
  </fieldset>
);

export const GroupEditor: FC<{ email: string; group: Group; values: Record<string, string>; photos: Photo[]; newEnquiries: number; notice?: string; error?: string }> = ({ email, group, values, photos, newEnquiries, notice, error }) => (
  <Shell title={group.title} section="pages" email={email} newEnquiries={newEnquiries} notice={notice} error={error}>
    <p class="crumbs"><a href="/admin/pages">Page text</a> › {group.title}</p>
    <p class="intro">{group.description}</p>
    <form method="post" class="stack" data-dirty>
      {group.fields.map((field) => {
        const value = values[field.key] ?? field.default;
        if (field.type === "photo") return <PhotoPicker field={field} value={value} photos={photos} />;
        return (
          <label>
            <span>{field.label}</span>
            {field.hint ? <small class="hint">{field.hint}</small> : null}
            {field.type === "text"
              ? <input class="in" name={field.key} value={value} maxlength={MAX_LENGTH.text} />
              : <textarea class="in" name={field.key} rows={field.type === "lines" ? Math.max(4, lines(value).length + 1) : Math.min(12, Math.max(3, Math.ceil(value.length / 70) + 1))} maxlength={MAX_LENGTH[field.type]}>{value}</textarea>}
          </label>
        );
      })}
      <div class="save-bar"><button class="btn" type="submit">Save changes</button><span class="hint">Saved changes are live straight away.</span></div>
    </form>
  </Shell>
);

export const PhotosPage: FC<{ uploads: boolean; email: string; photos: Photo[]; categories: string[]; usage: Map<string, string[]>; newEnquiries: number; notice?: string; error?: string }> = ({ uploads, email, photos, categories, usage, newEnquiries, notice, error }) => (
  <Shell title="Photos" section="photos" email={email} newEnquiries={newEnquiries} notice={notice} error={error}>
    {uploads ? null : <p class="flash err">Photo uploads turn on once photo storage (Cloudflare R2) is enabled for this account. You can still describe, crop, reorder and choose photos.</p>}
    <form class="upload" hidden={!uploads} method="post" action="/admin/photos/upload" enctype="multipart/form-data" data-upload>
      <label class="drop">
        <input type="file" name="files" accept="image/jpeg,image/png,image/webp,image/heic" multiple />
        <b>Upload photos</b>
        <span>JPG, PNG or WebP. They're resized for the web before upload.</span>
      </label>
      <p class="progress" aria-live="polite" data-progress />
    </form>
    <p class="intro">Photos appear in the Gallery in this order. To use a photo elsewhere, pick it under Page text.</p>
    <div class="photos">
      {photos.map((p, i) => (
        <form class="photo" method="post" action={`/admin/photos/${p.id}`}>
          <div class="focal" data-focal style={`--x:${p.focal_x}%;--y:${p.focal_y}%`}>
            <img src={media(p.key_md)} alt={p.alt || "Photo"} loading="lazy" />
            <i aria-hidden="true" />
          </div>
          <input type="hidden" name="focal_x" value={String(p.focal_x)} />
          <input type="hidden" name="focal_y" value={String(p.focal_y)} />
          <p class="hint">Tap the photo to set the part that stays in view when it's cropped.</p>
          <label>Description for screen readers<input class="in" name="alt" value={p.alt} maxlength={300} placeholder="e.g. Couple laughing at the booth" /></label>
          <label>Caption <small>(shown in the gallery viewer)</small><input class="in" name="caption" value={p.caption} maxlength={200} /></label>
          <label>Gallery category
            <select class="in" name="category"><option value="">None</option>{categories.map((cat) => <option {...(p.category === cat ? { selected: true } : {})}>{cat}</option>)}</select>
          </label>
          <label class="check"><input type="checkbox" name="in_gallery" value="1" {...(p.in_gallery ? { checked: true } : {})} /> Show in the Gallery</label>
          {usage.get(p.id)?.length ? <p class="hint">Also used on: {usage.get(p.id)!.join(", ")}</p> : null}
          <div class="row">
            <button class="btn sm" type="submit">Save</button>
            <button class="btn o sm" type="submit" formaction={`/admin/photos/${p.id}/move?dir=up`} disabled={i === 0} aria-label="Move earlier">↑</button>
            <button class="btn o sm" type="submit" formaction={`/admin/photos/${p.id}/move?dir=down`} disabled={i === photos.length - 1} aria-label="Move later">↓</button>
            <button class="btn danger sm" type="submit" formaction={`/admin/photos/${p.id}/delete`} data-confirm={usage.get(p.id)?.length ? `This photo is used on: ${usage.get(p.id)!.join(", ")}. Delete it anyway? Those spots will show the logo until you pick another photo.` : "Delete this photo? This can't be undone."}>Delete</button>
          </div>
        </form>
      ))}
    </div>
    {photos.length === 0 ? <p class="empty">No photos yet. Upload some above.</p> : null}
  </Shell>
);

/** Packages, add-ons and FAQs share one list-and-edit pattern. */
export interface ItemField { name: string; label: string; type: "text" | "textarea" | "number" | "checkbox"; hint?: string; max?: number; required?: boolean }
export const PACKAGE_FIELDS: ItemField[] = [
  { name: "name", label: "Name", type: "text", required: true, max: 60 },
  { name: "tagline", label: "Short description", type: "text", max: 160 },
  { name: "price", label: "Starting price (CAD, whole dollars)", type: "number", required: true },
  { name: "coverage", label: "Coverage", type: "text", hint: "e.g. 3 hours of coverage", max: 80 },
  { name: "summary", label: "Home page highlight", type: "text", hint: "Shown after coverage on the Home page, e.g. Unlimited prints", max: 80 },
  { name: "features", label: "What's included", type: "textarea", hint: "One per line.", max: 3000 },
  { name: "badge", label: "Badge", type: "text", hint: "e.g. Most popular. Filling this in highlights the package.", max: 30 },
  { name: "visible", label: "Show on the site", type: "checkbox" },
];
export const ADDON_FIELDS: ItemField[] = [
  { name: "name", label: "Name", type: "text", required: true, max: 60 },
  { name: "price", label: "Price (CAD, whole dollars)", type: "number", required: true },
  { name: "description", label: "Description", type: "textarea", max: 400 },
  { name: "visible", label: "Show on the site and in the contact form", type: "checkbox" },
];
export const FAQ_FIELDS: ItemField[] = [
  { name: "question", label: "Question", type: "text", required: true, max: 200 },
  { name: "answer", label: "Answer", type: "textarea", hint: "Questions without an answer stay hidden on the site.", max: 3000 },
  { name: "on_home", label: "Also show on the Home page", type: "checkbox" },
];

type Item = Package | Addon | Faq;
export const ItemsPage: FC<{
  email: string; section: "packages" | "addons" | "faqs"; title: string; intro: string; items: Item[]; fields: ItemField[];
  describe: (item: Item) => string; newEnquiries: number; notice?: string; error?: string; editing?: Partial<Item> & { id?: string };
}> = ({ email, section, title, intro, items, fields, describe, newEnquiries, notice, error, editing }) => {
  const base = `/admin/${section}`;
  const editor = (item: Partial<Item> & { id?: string }, legend: string) => (
    <form method="post" action={item.id ? `${base}/${item.id}` : base} class="stack item-form" data-dirty>
      <h2>{legend}</h2>
      {fields.map((f) => {
        const value = (item as Record<string, unknown>)[f.name];
        if (f.type === "checkbox") return <label class="check"><input type="checkbox" name={f.name} value="1" {...(value === undefined ? (f.name === "on_home" ? {} : { checked: true }) : value ? { checked: true } : {})} /> {f.label}</label>;
        return (
          <label>
            <span>{f.label}{f.required ? " *" : ""}</span>
            {f.hint ? <small class="hint">{f.hint}</small> : null}
            {f.type === "textarea"
              ? <textarea class="in" name={f.name} rows={6} maxlength={f.max}>{String(value ?? "")}</textarea>
              : <input class="in" name={f.name} type={f.type === "number" ? "number" : "text"} min={f.type === "number" ? 0 : undefined} step={f.type === "number" ? 1 : undefined} value={value === undefined ? "" : String(value)} maxlength={f.max} required={f.required} />}
          </label>
        );
      })}
      <div class="save-bar"><button class="btn" type="submit">{item.id ? "Save changes" : "Add"}</button>{item.id ? <a class="btn o" href={base}>Cancel</a> : null}</div>
    </form>
  );
  return (
    <Shell title={title} section={section} email={email} newEnquiries={newEnquiries} notice={notice} error={error}>
      <p class="intro">{intro}</p>
      {editing?.id ? editor(editing, `Edit ${describe(editing as Item).split(" · ")[0]}`) : null}
      <ol class="items">
        {items.map((item, i) => (
          <li>
            <div><b>{describe(item)}</b>{"visible" in item && !item.visible ? <span class="chip archived">Hidden</span> : null}{"answer" in item && !item.answer ? <span class="chip archived">No answer · hidden</span> : null}</div>
            <div class="row">
              <a class="btn o sm" href={`${base}?edit=${item.id}`}>Edit</a>
              <form method="post" action={`${base}/${item.id}/move?dir=up`}><button class="btn o sm" type="submit" disabled={i === 0} aria-label="Move up">↑</button></form>
              <form method="post" action={`${base}/${item.id}/move?dir=down`}><button class="btn o sm" type="submit" disabled={i === items.length - 1} aria-label="Move down">↓</button></form>
              <form method="post" action={`${base}/${item.id}/delete`} data-confirm={`Delete “${describe(item).split(" · ")[0]}”? This can't be undone.`}><button class="btn danger sm" type="submit">Delete</button></form>
            </div>
          </li>
        ))}
      </ol>
      {items.length === 0 ? <p class="empty">Nothing here yet.</p> : null}
      {!editing?.id ? editor(editing ?? {}, "Add new") : null}
    </Shell>
  );
};

export const AccountPage: FC<{ email: string; newEnquiries: number; notice?: string; error?: string }> = ({ email, newEnquiries, notice, error }) => (
  <Shell title="Account" section="account" email={email} newEnquiries={newEnquiries} notice={notice} error={error}>
    <form method="post" class="stack narrow">
      <h2>Change password</h2>
      <label>Current password<input class="in" type="password" name="current" autocomplete="current-password" required /></label>
      <label>New password <small>· at least 12 characters</small><input class="in" type="password" name="next" autocomplete="new-password" minlength={12} required /></label>
      <div class="save-bar"><button class="btn" type="submit">Change password</button></div>
    </form>
  </Shell>
);

export const describePackage = (p: Item) => { const x = p as Package; return `${x.name} · ${money(x.price)}${x.badge ? ` · ${x.badge}` : ""}`; };
export const describeAddon = (a: Item) => { const x = a as Addon; return `${x.name} · ${money(x.price)}`; };
export const describeFaq = (f: Item) => { const x = f as Faq; return `${x.question}${x.on_home ? " · on Home" : ""}`; };
