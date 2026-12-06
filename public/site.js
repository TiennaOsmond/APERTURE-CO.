// Aperture & Co. — menu, gallery, lightbox and the enquiry form. Pages work without it.
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // Mobile menu
  const burger = $("[data-menu]");
  const menu = $("#menu");
  if (burger && menu) {
    const set = (open) => {
      menu.classList.toggle("open", open);
      burger.setAttribute("aria-expanded", String(open));
      burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      document.body.style.overflow = open ? "hidden" : "";
    };
    burger.addEventListener("click", () => set(!menu.classList.contains("open")));
    document.addEventListener("keydown", (event) => { if (event.key === "Escape") set(false); });
    matchMedia("(min-width: 901px)").addEventListener("change", (event) => { if (event.matches) set(false); });
  }

  // Gallery: filters, load more, lightbox
  const gallery = $("[data-gallery]");
  if (gallery) {
    const tiles = $$("button", gallery);
    const more = $("[data-load-more]");
    let filter = "";
    let expanded = false;
    const visible = () => tiles.filter((tile) => !tile.hidden);
    const render = () => {
      const matching = tiles.filter((tile) => !filter || tile.dataset.category === filter);
      tiles.forEach((tile) => { tile.hidden = true; });
      matching.forEach((tile, index) => { tile.hidden = !expanded && index >= 12; });
      if (more) more.parentElement.hidden = expanded || matching.length <= 12;
    };
    $$("[data-filter]").forEach((button) => button.addEventListener("click", () => {
      filter = button.dataset.filter;
      $$("[data-filter]").forEach((other) => {
        const on = other === button;
        other.setAttribute("aria-pressed", String(on));
        other.classList.toggle("o", !on);
      });
      render();
    }));
    more?.addEventListener("click", () => { expanded = true; render(); });

    const box = $("[data-lightbox]");
    const img = $("[data-lb-img]", box);
    const cap = $("[data-lb-cap]", box);
    const count = $("[data-lb-count]", box);
    let index = 0;
    let opener = null;
    const show = (i) => {
      const list = visible();
      index = (i + list.length) % list.length;
      const tile = list[index];
      img.src = tile.dataset.full;
      img.alt = $("img", tile).alt;
      cap.textContent = tile.dataset.caption || "";
      count.textContent = `${filter ? `${filter} · ` : ""}${index + 1} of ${list.length}`;
    };
    const open = (tile) => {
      opener = tile;
      box.hidden = false;
      document.body.style.overflow = "hidden";
      show(visible().indexOf(tile));
      $("[data-lb-close]", box).focus();
    };
    const close = () => {
      box.hidden = true;
      document.body.style.overflow = "";
      img.removeAttribute("src");
      opener?.focus();
    };
    tiles.forEach((tile) => tile.addEventListener("click", () => open(tile)));
    $("[data-lb-close]", box).addEventListener("click", close);
    $("[data-lb-prev]", box).addEventListener("click", () => show(index - 1));
    $("[data-lb-next]", box).addEventListener("click", () => show(index + 1));
    box.addEventListener("click", (event) => { if (event.target === box || event.target.classList.contains("stage")) close(); });
    document.addEventListener("keydown", (event) => {
      if (box.hidden) return;
      if (event.key === "Escape") close();
      else if (event.key === "ArrowLeft") show(index - 1);
      else if (event.key === "ArrowRight") show(index + 1);
      else if (event.key === "Tab") {
        const focusable = $$("button, a", box);
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });
    let startX = null;
    box.addEventListener("touchstart", (event) => { startX = event.touches[0].clientX; }, { passive: true });
    box.addEventListener("touchend", (event) => {
      if (startX === null) return;
      const dx = event.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(index + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  // Enquiry form: same rules and words as the server.
  const form = $("[data-enquiry]");
  if (form) {
    const MESSAGES = {
      name: "Enter your name.",
      email: "Enter a valid email, like name@example.com.",
      event_type: "Choose an event type.",
      event_date: "Choose your event date.",
      event_date_past: "Choose a date that hasn't passed.",
      venue: "Enter the venue or city.",
    };
    const params = new URLSearchParams(location.search);
    const pkg = params.get("package");
    if (pkg && form.package && !form.package.value) form.package.value = pkg;

    const check = () => {
      const errors = {};
      const value = (name) => form[name].value.trim();
      if (!value("name")) errors.name = MESSAGES.name;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value("email"))) errors.email = MESSAGES.email;
      if (!value("event_type")) errors.event_type = MESSAGES.event_type;
      const date = value("event_date");
      if (!date) errors.event_date = MESSAGES.event_date;
      else if (form.event_date.min && date < form.event_date.min) errors.event_date = MESSAGES.event_date_past;
      if (!value("venue")) errors.venue = MESSAGES.venue;
      return errors;
    };
    const paint = (errors) => {
      $$("[data-err]", form).forEach((slot) => {
        const name = slot.dataset.err;
        slot.textContent = errors[name] || "";
        const input = form[name];
        if (input && input.setAttribute) {
          if (errors[name]) input.setAttribute("aria-invalid", "true");
          else input.removeAttribute("aria-invalid");
        }
      });
      const summary = $("[data-summary]", form);
      const n = Object.keys(errors).length;
      if (summary) {
        summary.hidden = n === 0;
        summary.textContent = n ? `Please fix the ${n === 1 ? "field" : `${n} fields`} marked below.` : "";
      }
      return n;
    };
    // Clear a field's error as soon as it is fixed.
    form.addEventListener("input", (event) => {
      const name = event.target.name;
      const slot = $(`[data-err="${name}"]`, form);
      if (slot && slot.textContent && !check()[name]) { slot.textContent = ""; event.target.removeAttribute("aria-invalid"); }
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      $(".send-err", form)?.remove();
      const errors = check();
      if (paint(errors)) {
        const summary = $("[data-summary]", form);
        summary.focus();
        form[Object.keys(errors)[0]]?.focus?.();
        return;
      }
      const button = $("[data-submit]", form);
      button.disabled = true;
      button.textContent = "Sending…";
      try {
        const response = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { "X-Enquiry": "fetch" } });
        if (!response.ok && response.status !== 422) throw new Error(String(response.status));
        const doc = new DOMParser().parseFromString(await response.text(), "text/html");
        const panel = doc.getElementById("form");
        if (!panel) throw new Error("no panel");
        $("#form").replaceWith(panel);
        panel.scrollIntoView({ behavior: "smooth", block: "start" });
        (panel.querySelector("[role=status] h2") || panel.querySelector("[role=alert]"))?.setAttribute("tabindex", "-1");
        (panel.querySelector("[role=status] h2") || panel.querySelector("[role=alert]"))?.focus();
      } catch {
        button.disabled = false;
        button.textContent = "Try again";
        const box = document.createElement("div");
        box.className = "send-err";
        box.setAttribute("role", "alert");
        const email = form.dataset.email;
        box.innerHTML = "<p><b>We couldn't send your request.</b> Your details are still here. Check your connection and try again" + (email ? ", or email us at " + email.replace(/[<>&"]/g, "") : "") + ".</p>";
        form.prepend(box);
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });
  }
})();
