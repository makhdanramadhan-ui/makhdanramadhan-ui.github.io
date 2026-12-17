(() => {
  const sheet = document.getElementById("site-sheet");
  const toggles = document.querySelectorAll("[data-sheet-toggle]");

  if (sheet && toggles.length) {
    const opener = document.querySelector(".menu-toggle");
    const setOpen = (open) => {
      sheet.classList.toggle("is-open", open);
      sheet.inert = !open;
      document.body.classList.toggle("has-sheet", open);
      opener?.setAttribute("aria-expanded", String(open));
      if (open) sheet.querySelector("a, button")?.focus({ preventScroll: true });
      else opener?.focus({ preventScroll: true });
    };
    sheet.inert = true;
    for (const toggle of toggles) {
      toggle.addEventListener("click", () => setOpen(!sheet.classList.contains("is-open")));
    }
    sheet.addEventListener("click", (event) => {
      if (event.target.closest("nav a")) setOpen(false);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && sheet.classList.contains("is-open")) setOpen(false);
    });
    matchMedia("(min-width: 1021px)").addEventListener("change", (event) => {
      if (event.matches && sheet.classList.contains("is-open")) setOpen(false);
    });
  }

  for (const facade of document.querySelectorAll(".yt-facade[data-yt-src]")) {
    facade.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      const raw = facade.dataset.ytSrc;
      const sep = raw.includes("?") ? "&" : "?";
      iframe.src = `${raw}${sep}autoplay=1`;
      iframe.title = facade.dataset.ytTitle || "YouTube video";
      if (facade.dataset.ytWidth) iframe.width = facade.dataset.ytWidth;
      if (facade.dataset.ytHeight) iframe.height = facade.dataset.ytHeight;
      const allowFs = facade.dataset.ytFs !== "0";
      iframe.allow = allowFs
        ? "autoplay; encrypted-media; picture-in-picture; fullscreen"
        : "autoplay; encrypted-media; picture-in-picture";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      if (allowFs) iframe.allowFullscreen = true;
      facade.replaceWith(iframe);
    });
  }

  for (const card of document.querySelectorAll("[data-spotlight]")) {
    card.addEventListener(
      "pointermove",
      (event) => {
        const box = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", `${event.clientX - box.left}px`);
        card.style.setProperty("--spot-y", `${event.clientY - box.top}px`);
      },
      { passive: true },
    );
  }

  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    const aura = document.createElement("div");
    aura.className = "cursor-aura";
    aura.setAttribute("aria-hidden", "true");
    document.body.append(aura);
    document.addEventListener(
      "pointermove",
      (event) => {
        aura.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0)`;
        aura.classList.toggle("is-visible", !event.target.closest("[data-aura-off], [data-spotlight]"));
      },
      { passive: true },
    );
    document.documentElement.addEventListener("pointerleave", () => aura.classList.remove("is-visible"));
  }

  const revealables = document.querySelectorAll("[data-reveal]");
  if (!("IntersectionObserver" in window)) {
    for (const element of revealables) element.classList.add("is-revealed");
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -12% 0px" },
  );
  for (const element of revealables) observer.observe(element);
})();
