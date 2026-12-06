// Admin helpers: confirm deletes, warn about unsaved edits, focal point, and photo upload with in-browser resizing.
(() => {
  // Confirm before destructive actions (forms and buttons with data-confirm).
  document.addEventListener("submit", (event) => {
    const button = event.submitter;
    const message = (button && button.dataset.confirm) || event.target.dataset.confirm;
    if (message && !confirm(message)) event.preventDefault();
    else event.target.dataset.submitting = "1";
  });

  // Unsaved changes on long forms.
  document.querySelectorAll("form[data-dirty]").forEach((form) => {
    let dirty = false;
    form.addEventListener("input", () => { dirty = true; });
    form.addEventListener("change", () => { dirty = true; });
    form.addEventListener("submit", () => { dirty = false; });
    addEventListener("beforeunload", (event) => { if (dirty) { event.preventDefault(); event.returnValue = ""; } });
  });

  // Focal point: tap where the photo should stay in view when cropped.
  document.querySelectorAll("[data-focal]").forEach((box) => {
    const form = box.closest("form");
    box.addEventListener("click", (event) => {
      const rect = box.getBoundingClientRect();
      const x = Math.round(((event.clientX - rect.left) / rect.width) * 100);
      const y = Math.round(((event.clientY - rect.top) / rect.height) * 100);
      box.style.setProperty("--x", `${x}%`);
      box.style.setProperty("--y", `${y}%`);
      form.focal_x.value = String(x);
      form.focal_y.value = String(y);
    });
  });

  // Upload: resize each photo to 2400 / 1200 / 480 px JPEGs, then send one photo per request.
  const upload = document.querySelector("[data-upload]");
  if (upload) {
    const input = upload.querySelector("input[type=file]");
    const drop = upload.querySelector(".drop");
    const progress = upload.querySelector("[data-progress]");
    const resize = (bitmap, longEdge, quality) => {
      const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("resize"))), "image/jpeg", quality));
    };
    const send = async (files) => {
      const list = [...files].filter((file) => file.type.startsWith("image/"));
      if (!list.length) return;
      input.disabled = true;
      let done = 0;
      const failed = [];
      for (const file of list) {
        progress.textContent = `Uploading ${done + 1} of ${list.length}: ${file.name}…`;
        try {
          const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
          const [full, md, thumb] = await Promise.all([resize(bitmap, 2400, 0.86), resize(bitmap, 1200, 0.84), resize(bitmap, 480, 0.8)]);
          const scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
          const body = new FormData();
          body.append("full", full, "full.jpg");
          body.append("md", md, "md.jpg");
          body.append("thumb", thumb, "thumb.jpg");
          body.append("width", String(Math.round(bitmap.width * scale)));
          body.append("height", String(Math.round(bitmap.height * scale)));
          const response = await fetch(upload.action, { method: "POST", body, headers: { "X-Upload": "fetch" } });
          if (!response.ok) throw new Error(String(response.status));
          done++;
        } catch {
          failed.push(file.name);
        }
      }
      if (failed.length) {
        progress.textContent = `Uploaded ${done} of ${list.length}. Couldn't upload: ${failed.join(", ")}. Check the file type (JPG, PNG or WebP) and try again.`;
        input.disabled = false;
        if (done) setTimeout(() => location.assign("/admin/photos?ok=uploaded"), 2500);
      } else {
        location.assign("/admin/photos?ok=uploaded");
      }
    };
    input.addEventListener("change", () => send(input.files));
    upload.addEventListener("submit", (event) => event.preventDefault());
    ["dragenter", "dragover"].forEach((type) => drop.addEventListener(type, (event) => { event.preventDefault(); drop.classList.add("over"); }));
    ["dragleave", "drop"].forEach((type) => drop.addEventListener(type, () => drop.classList.remove("over")));
    drop.addEventListener("drop", (event) => { event.preventDefault(); send(event.dataTransfer.files); });
  }
})();
