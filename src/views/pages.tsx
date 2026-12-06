import type { FC } from "hono/jsx";
import { lines, paragraphs, type Content } from "../lib/content";
import type { Addon, Faq, Package, Photo } from "../lib/db";
import { formatEventDate, type EnquiryErrors, type EnquiryInput } from "../lib/enquiry";
import { Check, Layout, Mark, Pic, QuoteBanner, instagramUrl, media, money } from "./ui";

type Photos = Map<string, Photo>;
const pick = (photos: Photos, id: string) => (id ? photos.get(id) : undefined);

const Faqs: FC<{ faqs: Faq[] }> = ({ faqs }) => (
  <div>
    {faqs.map((faq, index) => (
      <details class="q" {...(index === 0 ? { open: true } : {})}>
        <summary><h3>{faq.question}</h3><i aria-hidden="true" /></summary>
        <div class="a">{paragraphs(faq.answer).map((p) => <p style="margin-top:8px">{p}</p>)}</div>
      </details>
    ))}
  </div>
);

export const HomePage: FC<{ c: Content; photos: Photos; packages: Package[]; faqs: Faq[] }> = ({ c, photos, packages, faqs }) => {
  const stats = [1, 2, 3, 4].map((n) => ({ v: c(`home.stat${n}_value`), l: c(`home.stat${n}_label`) })).filter((s) => s.v);
  const cards = [1, 2, 3, 4].map((n) => ({ title: c(`home.card${n}_title`), text: c(`home.card${n}_text`), photo: pick(photos, c(`home.card${n}_photo`)) })).filter((card) => card.title);
  const steps = [1, 2, 3, 4].map((n) => ({ title: c(`home.step${n}_title`), text: c(`home.step${n}_text`) })).filter((s) => s.title);
  const howPhotos = [1, 2, 3].map((n) => pick(photos, c(`home.how_photo${n}`))).filter(Boolean) as Photo[];
  const teaser = [1, 2, 3, 4, 5].map((n) => pick(photos, c(`home.gallery_photo${n}`))).filter(Boolean) as Photo[];
  const hero = pick(photos, c("home.hero_photo"));
  return (
    <Layout c={c} page="home" title="Aperture & Co. · Photo booth experiences in Toronto & the GTA" image={hero ? media(hero.key_md) : undefined}>
      <section style="padding:96px 0 140px">
        <div class="w hero">
          <div>
            <p class="eb">{c("home.hero_eyebrow")}</p>
            <h1 style="margin-top:28px">{c("home.hero_title_1")}<br /><em style="font-style:italic;color:var(--goldt)">{c("home.hero_title_em")}</em> {c("home.hero_title_2")}</h1>
            <p class="lead" style="margin-top:28px">{c("home.hero_lead")}</p>
            <div style="display:flex;gap:16px;margin-top:40px;flex-wrap:wrap"><a class="btn" href="/packages">View packages</a><a class="btn o" href="/contact">Get a quote</a></div>
          </div>
          <div style="position:relative">
            <Pic photo={hero} style="height:560px" eager sizes="(max-width: 900px) 100vw, 560px" />
            {c("site.tagline") ? (
              <div class="hero-badge"><Mark size={32} /><div><p style="font:500 18px var(--d)">{c("site.tagline")}</p><p class="m" style="font-size:13px">Aperture &amp; Co.</p></div></div>
            ) : null}
          </div>
        </div>
      </section>
      {stats.length ? (
        <section class="dk" style="padding:56px 0">
          <div class="w stats" style={`--n:${stats.length}`}>{stats.map((s) => <div><p class="v">{s.v}</p><p class="l">{s.l}</p></div>)}</div>
        </section>
      ) : null}
      {cards.length ? (
        <section class="sec">
          <div class="w">
            <div class="head-row"><div><p class="eb">{c("home.services_eyebrow")}</p><h2 style="margin-top:20px;max-width:640px">{c("home.services_title")}</h2></div><a class="lnk" href="/gallery">View gallery</a></div>
            <div class="grid4" style={`--n:${Math.min(cards.length, 4)}`}>
              {cards.map((card) => <article><Pic photo={card.photo} sizes="(max-width: 600px) 50vw, 300px" /><h3 style="margin-top:24px">{card.title}</h3><p class="m" style="margin-top:10px;font-size:15px">{card.text}</p></article>)}
            </div>
          </div>
        </section>
      ) : null}
      <section class="sec alt">
        <div class="w">
          <p class="eb">{c("home.how_eyebrow")}</p><h2 style="margin-top:20px">{c("home.how_title")}</h2>
          <div class="steps">{steps.map((s, i) => <div><p class="n">{String(i + 1).padStart(2, "0")}</p><h3 style="margin-top:16px;font-size:22px">{s.title}</h3><p class="m" style="margin-top:12px;font-size:15px">{s.text}</p></div>)}</div>
          {howPhotos.length ? <div class="hiw">{howPhotos.map((photo) => <Pic photo={photo} sizes="(max-width: 600px) 100vw, 400px" />)}</div> : null}
        </div>
      </section>
      {packages.length ? (
        <section class="sec">
          <div class="w">
            <div class="head-row"><div><p class="eb">{c("home.packages_eyebrow")}</p><h2 style="margin-top:20px">{c("home.packages_title")}</h2></div><a class="lnk" href="/packages">Compare all packages</a></div>
            <div class="grid3" style="margin-top:56px">
              {packages.map((p) => (
                <a class={`pcard${p.badge ? " f" : ""}`} href="/packages" style="text-decoration:none;display:block">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><h3>{p.name}</h3>{p.badge ? <span class="pill">{p.badge}</span> : null}</div>
                  <p class="price">{money(p.price)}</p>
                  <p class="sum">{[p.coverage, p.summary].filter(Boolean).join(" · ")}</p>
                </a>
              ))}
            </div>
            {c("home.packages_note") ? <p class="m" style="margin-top:24px;font-size:14px">{c("home.packages_note")}</p> : null}
          </div>
        </section>
      ) : null}
      {teaser.length ? (
        <section class="sec dk">
          <div class="w">
            <div class="head-row"><div><p class="eb">{c("home.gallery_eyebrow")}</p><h2 style="margin-top:20px">{c("home.gallery_title")}</h2></div><a class="lnk" href="/gallery">See the full gallery</a></div>
            <div class="gt">{teaser.map((photo, i) => <Pic photo={photo} sizes={i === 0 ? "(max-width: 600px) 100vw, 600px" : "(max-width: 600px) 50vw, 300px"} />)}</div>
          </div>
        </section>
      ) : null}
      {faqs.length ? (
        <section class="sec">
          <div class="w faqt">
            <div><p class="eb">{c("home.faq_eyebrow")}</p><h2 style="margin-top:20px">{c("home.faq_title")}</h2><a class="lnk" href="/packages#questions" style="display:inline-block;margin-top:32px">All questions</a></div>
            <Faqs faqs={faqs} />
          </div>
        </section>
      ) : null}
      <QuoteBanner c={c} />
    </Layout>
  );
};

export const PackagesPage: FC<{ c: Content; photos: Photos; packages: Package[]; addons: Addon[]; faqs: Faq[] }> = ({ c, photos, packages, addons, faqs }) => {
  const setup = pick(photos, c("packages.setup_photo"));
  return (
    <Layout c={c} page="packages" title="Packages & pricing · Aperture & Co.">
      <section style="padding:112px 0 72px;text-align:center">
        <div class="w"><p class="eb c">{c("packages.eyebrow")}</p><h1 style="margin:28px auto 0;max-width:820px">{c("packages.title")}</h1><p class="lead" style="margin:24px auto 0">{c("packages.lead")}</p></div>
      </section>
      {setup ? (
        <section style="padding-bottom:56px">
          <div class="w"><Pic photo={setup} style="height:520px" sizes="(max-width: 1200px) 100vw, 1104px" />{c("packages.setup_caption") ? <p class="m" style="margin-top:16px;font-size:14px">{c("packages.setup_caption")}</p> : null}</div>
        </section>
      ) : null}
      <section style="padding-bottom:120px">
        <div class="w">
          <div class="grid3 pc">
            {packages.map((p) => (
              <div class={p.badge ? "f" : ""}>
                {p.badge ? <div class="ribbon">{p.badge}</div> : null}
                <h3 style="font-size:32px">{p.name}</h3>
                {p.tagline ? <p class="tag">{p.tagline}</p> : null}
                <div class="from"><span>From</span><span>{money(p.price)}</span></div>
                {p.coverage ? <p style="font-weight:600;font-size:15px">{p.coverage}</p> : null}
                <div class="rule" />
                <ul>{lines(p.features).map((feature) => <li><Check />{feature}</li>)}</ul>
                <a class={`btn ${p.badge ? "g" : "o"}`} href={`/contact?package=${encodeURIComponent(p.name)}`}>Inquire now</a>
              </div>
            ))}
          </div>
          {c("packages.price_note") ? <p class="m" style="text-align:center;margin-top:32px;font-size:14px">{c("packages.price_note")}</p> : null}
        </div>
      </section>
      {addons.length ? (
        <section class="sec alt">
          <div class="w">
            <div class="head-row"><div><p class="eb">{c("packages.addons_eyebrow")}</p><h2 style="margin-top:20px">{c("packages.addons_title")}</h2></div><p class="lead">{c("packages.addons_lead")}</p></div>
            <div class="ad">{addons.map((a) => <div><div class="t"><h3>{a.name}</h3><span>{money(a.price)}</span></div>{a.description ? <p class="m" style="margin-top:12px;font-size:15px">{a.description}</p> : null}</div>)}</div>
          </div>
        </section>
      ) : null}
      {faqs.length ? (
        <section class="sec" id="questions">
          <div class="w faqt wide">
            <div><p class="eb">{c("packages.faq_eyebrow")}</p><h2 style="margin-top:20px">{c("packages.faq_title")}</h2><p class="m" style="margin-top:20px">Can't find your answer? <a class="lnk" href="/contact" style="font-size:12px">Contact us</a></p></div>
            <Faqs faqs={faqs} />
          </div>
        </section>
      ) : null}
      <QuoteBanner c={c} />
    </Layout>
  );
};

export const GalleryPage: FC<{ c: Content; photos: Photo[] }> = ({ c, photos }) => {
  const categories = lines(c("gallery.categories")).filter((category) => photos.some((photo) => photo.category === category));
  return (
    <Layout c={c} page="gallery" title="Gallery · Aperture & Co.">
      <section style="padding:112px 0 56px">
        <div class="w">
          <p class="eb">{c("gallery.eyebrow")}</p><h1 style="margin-top:28px;max-width:760px">{c("gallery.title")}</h1><p class="lead" style="margin-top:24px">{c("gallery.lead")}</p>
          {categories.length ? (
            <div class="flt" role="group" aria-label="Filter photos">
              <button class="btn sm" type="button" data-filter="" aria-pressed="true">All</button>
              {categories.map((category) => <button class="btn o sm" type="button" data-filter={category} aria-pressed="false">{category}</button>)}
            </div>
          ) : null}
        </div>
      </section>
      <section style="padding-bottom:120px">
        <div class="w">
          <div class="mas" data-gallery data-button={c("gallery.lightbox_button")}>
            {photos.map((photo, index) => (
              <button type="button" data-category={photo.category} data-full={media(photo.key_full)} data-caption={photo.caption} aria-label={`Open photo: ${photo.alt || "event photo"}`} {...(index >= 12 ? { hidden: true, "data-more": "" } : {})}>
                <img src={media(photo.key_md)} srcset={`${media(photo.key_thumb)} 480w, ${media(photo.key_md)} 1200w`} sizes="(max-width: 600px) 50vw, 380px" width={photo.width} height={photo.height} alt={photo.alt} loading={index < 6 ? "eager" : "lazy"} decoding="async" />
              </button>
            ))}
          </div>
          {photos.length > 12 ? <div style="text-align:center;margin-top:48px"><button class="btn o" type="button" data-load-more>Load more</button></div> : null}
        </div>
      </section>
      <div class="lb" hidden role="dialog" aria-modal="true" aria-label="Photo viewer" data-lightbox>
        <div class="top"><span data-lb-count /><button class="x" type="button" aria-label="Close" data-lb-close><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button></div>
        <div class="stage">
          <button class="nb" type="button" aria-label="Previous photo" data-lb-prev><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg></button>
          <img alt="" data-lb-img />
          <button class="nb" type="button" aria-label="Next photo" data-lb-next><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg></button>
        </div>
        <div class="bot"><p class="cap" data-lb-cap /><a class="btn g" href="/contact">{c("gallery.lightbox_button")}</a></div>
      </div>
      <QuoteBanner c={c} />
    </Layout>
  );
};

export const AboutPage: FC<{ c: Content; photos: Photos }> = ({ c, photos }) => {
  const story = paragraphs(c("about.story"));
  const diffs = [1, 2, 3].map((n) => ({ title: c(`about.diff${n}_title`), text: c(`about.diff${n}_text`) })).filter((d) => d.title);
  const cities = lines(c("about.area_cities"));
  const areaPhoto = pick(photos, c("about.area_photo"));
  return (
    <Layout c={c} page="about" title="About · Aperture & Co.">
      <section style="padding:112px 0">
        <div class="w ab-hero">
          <div><p class="eb">{c("about.eyebrow")}</p><h1 style="margin-top:28px">{c("about.title")}</h1>{c("about.intro") ? <p class="lead" style="margin-top:28px">{c("about.intro")}</p> : null}</div>
          <Pic photo={pick(photos, c("about.hero_photo"))} style="height:520px" eager sizes="(max-width: 900px) 100vw, 550px" />
        </div>
      </section>
      {story.length || c("about.quote") ? (
        <section class="sec alt">
          <div class="w st">
            <div><p class="eb">{c("about.story_eyebrow")}</p><h2 style="margin-top:20px">{c("about.story_title")}</h2></div>
            <div class="story">
              {story.map((p) => <p>{p}</p>)}
              {c("about.quote") ? <p class="pull">{c("about.quote")}</p> : null}
              {c("about.quote_name") ? <p style="font-size:15px">{c("about.quote_name")}</p> : null}
            </div>
          </div>
        </section>
      ) : null}
      {diffs.length ? (
        <section class="sec">
          <div class="w">
            <p class="eb">{c("about.diff_eyebrow")}</p><h2 style="margin-top:20px;max-width:720px">{c("about.diff_title")}</h2>
            <div class="grid3 diff" style="margin-top:56px">{diffs.map((d) => <div><Mark size={32} /><h3 style="margin-top:24px">{d.title}</h3><p class="m" style="margin-top:12px">{d.text}</p></div>)}</div>
          </div>
        </section>
      ) : null}
      <section class="sec dk">
        <div class="w area">
          <div>
            <p class="eb">{c("about.area_eyebrow")}</p><h2 style="margin-top:20px">{c("about.area_title")}</h2><p class="lead" style="margin-top:20px">{c("about.area_lead")}</p>
            {cities.length ? <ul class="cities">{cities.map((city) => <li>{city}</li>)}</ul> : null}
          </div>
          {areaPhoto ? <Pic photo={areaPhoto} style="height:420px" /> : <div class="mark" style="height:420px"><Mark size={56} color="#D4B26F" /></div>}
        </div>
      </section>
      <QuoteBanner c={c} />
    </Layout>
  );
};

export interface ContactState {
  values: Partial<EnquiryInput>;
  errors: EnquiryErrors;
  sendError?: boolean;
  sent?: EnquiryInput;
}

const Field: FC<{ name: keyof EnquiryInput; label: string; required?: boolean; errors: EnquiryErrors; full?: boolean; children: unknown }> = ({ name, label, required, errors, full, children }) => (
  <div class={full ? "full" : ""}>
    <label class="fl" for={`f-${name}`}>{label} {required ? "*" : <small>(optional)</small>}</label>
    {children}
    <p class="ferr" id={`e-${name}`} data-err={name}>{errors[name] ?? ""}</p>
  </div>
);

export const ContactPage: FC<{ c: Content; packages: Package[]; addons: Addon[]; state: ContactState; today: string }> = ({ c, packages, addons, state, today }) => {
  const { values: v, errors } = state;
  const email = c("site.email");
  const phone = c("site.phone");
  const ig = c("site.instagram");
  const errorCount = Object.keys(errors).length;
  const invalid = (name: keyof EnquiryInput) => (errors[name] ? { "aria-invalid": "true", "aria-describedby": `e-${name}` } : { "aria-describedby": `e-${name}` });
  const chosen = new Set(v.addons ?? []);
  return (
    <Layout c={c} page="contact" title="Contact · Aperture & Co.">
      <section style="padding:96px 0 120px">
        <div class="w ct">
          <div>
            <p class="eb">{c("contact.eyebrow")}</p><h1 style="margin-top:28px">{c("contact.title")}</h1><p class="lead" style="margin-top:24px">{c("contact.lead")}</p>
            <div class="info">
              {email ? <div><p class="k">Email</p><p class="v"><a href={`mailto:${email}`}>{email}</a></p></div> : null}
              {phone ? <div><p class="k">Phone</p><p class="v"><a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>{phone}</a></p></div> : null}
              {ig ? <div><p class="k">Social</p><p class="v"><a href={instagramUrl(ig)} rel="noopener" target="_blank">@{ig.replace(/^@/, "")}</a></p></div> : null}
              {c("site.based_in") ? <div><p class="k">Based in</p><p class="v">{c("site.based_in")}</p></div> : null}
            </div>
          </div>
          <div class="panel" id="form">
            {state.sent ? (
              <div class="ok" role="status">
                <div class="tick"><Check /></div>
                <h2>Thank you, {state.sent.name.split(" ")[0]}.</h2>
                <p class="lead" style="margin:16px auto 0;text-align:center">Your request is in. We'll reply to {state.sent.email} with availability and a quote for {formatEventDate(state.sent.event_date)}.</p>
                <dl>
                  <div><dt>Event</dt><dd>{state.sent.event_type}</dd></div>
                  <div><dt>Venue</dt><dd>{state.sent.venue}</dd></div>
                  {state.sent.package ? <div><dt>Package</dt><dd>{state.sent.package}</dd></div> : null}
                  {state.sent.addons.length ? <div><dt>Add-ons</dt><dd>{state.sent.addons.join(", ")}</dd></div> : null}
                </dl>
                <div class="acts"><a class="btn o" href="/packages">View packages</a><a class="btn" href="/">Back to home</a></div>
              </div>
            ) : (
              <form method="post" action="/contact#form" novalidate data-enquiry data-email={email}>
                {state.sendError ? (
                  <div class="send-err" role="alert"><p><b>We couldn't send your request.</b> Your details are still here. Check your connection and try again{email ? `, or email us at ${email}` : ""}.</p></div>
                ) : errorCount ? (
                  <p class="summary-err" role="alert" tabindex={-1} data-summary>Please fix the {errorCount === 1 ? "field" : `${errorCount} fields`} marked below.</p>
                ) : <p class="summary-err" role="alert" tabindex={-1} data-summary hidden />}
                <div class="fg">
                  <Field name="name" label="Full name" required errors={errors}><input class="in" id="f-name" name="name" autocomplete="name" placeholder="Your name" maxlength={120} value={v.name ?? ""} {...invalid("name")} /></Field>
                  <Field name="email" label="Email" required errors={errors}><input class="in" id="f-email" name="email" type="email" autocomplete="email" placeholder="you@example.com" maxlength={200} value={v.email ?? ""} {...invalid("email")} /></Field>
                  <Field name="phone" label="Phone" errors={errors}><input class="in" id="f-phone" name="phone" type="tel" autocomplete="tel" placeholder="(416) 555-0000" maxlength={40} value={v.phone ?? ""} {...invalid("phone")} /></Field>
                  <Field name="event_type" label="Event type" required errors={errors}>
                    <select class="in" id="f-event_type" name="event_type" {...invalid("event_type")}>
                      <option value="">Select…</option>
                      {lines(c("contact.event_types")).map((type) => <option value={type} {...(v.event_type === type ? { selected: true } : {})}>{type}</option>)}
                    </select>
                  </Field>
                  <Field name="event_date" label="Event date" required errors={errors}><input class="in" id="f-event_date" name="event_date" type="date" min={today} value={v.event_date ?? ""} {...invalid("event_date")} /></Field>
                  <Field name="venue" label="Venue or city" required errors={errors}><input class="in" id="f-venue" name="venue" placeholder="Venue name or city" maxlength={200} value={v.venue ?? ""} {...invalid("venue")} /></Field>
                  <Field name="guests" label="Guest count" errors={errors}><input class="in" id="f-guests" name="guests" inputmode="numeric" placeholder="Approx. guests" maxlength={20} value={v.guests ?? ""} {...invalid("guests")} /></Field>
                  <Field name="package" label="Package interest" errors={errors}>
                    <select class="in" id="f-package" name="package" {...invalid("package")}>
                      <option value="">Not sure yet</option>
                      {packages.map((p) => <option value={p.name} {...(v.package === p.name ? { selected: true } : {})}>{p.name}</option>)}
                    </select>
                  </Field>
                  {addons.length ? (
                    <fieldset class="full" style="border:0">
                      <legend class="fl">Add-ons you're interested in <small>(optional)</small></legend>
                      <div class="chips">{addons.map((a) => <label><input type="checkbox" name="addons" value={a.name} {...(chosen.has(a.name) ? { checked: true } : {})} /><span>{a.name}</span></label>)}</div>
                    </fieldset>
                  ) : null}
                  <Field name="message" label="Tell us about your event" errors={errors} full><textarea class="in" id="f-message" name="message" placeholder="Theme, timing, anything we should know" maxlength={3000} {...invalid("message")}>{v.message ?? ""}</textarea></Field>
                  <div class="hp" aria-hidden="true"><label>Website <input name="website" tabindex={-1} autocomplete="off" /></label></div>
                  <div class="full" style="display:flex;align-items:center;gap:24px;flex-wrap:wrap">
                    <button class="btn" type="submit" style="width:auto" data-submit>{state.sendError ? "Try again" : "Send request"}</button>
                    {c("contact.privacy") ? <p class="m" style="font-size:13px">{c("contact.privacy")}</p> : null}
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </Layout>
  );
};

export const NotFoundPage: FC<{ c: Content }> = ({ c }) => (
  <Layout c={c} page={null} title="Page not found · Aperture & Co.">
    <section class="sec"><div class="w" style="text-align:center"><p class="eb c">404</p><h1 style="margin-top:28px">This page isn't here.</h1><p class="lead" style="margin:24px auto 0">It may have moved. Try the home page or get in touch.</p><div style="display:flex;gap:16px;justify-content:center;margin-top:40px;flex-wrap:wrap"><a class="btn" href="/">Back to home</a><a class="btn o" href="/contact">Contact us</a></div></div></section>
  </Layout>
);
