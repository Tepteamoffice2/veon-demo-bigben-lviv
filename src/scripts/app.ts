// Page behaviour: language switcher, mobile menu, header state, active nav item, mobile action bar.
// Without JS every language panel is visible as a list and the menu link points to the footer navigation.

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- languages ---------- */
const switchBtns = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-switch] [data-pick]"));
const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-panel]"));

function selectLanguage(code: string, animate: boolean): void {
  if (!panels.some((p) => p.dataset.panel === code)) return;
  switchBtns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pick === code)));
  panels.forEach((p) => {
    const on = p.dataset.panel === code;
    p.hidden = !on;
    if (on && animate && !reduceMotion.matches) {
      p.classList.remove("is-writing");
      void p.offsetWidth; // restart the "writing" effect
      p.classList.add("is-writing");
    }
  });
}

if (switchBtns.length && panels.length) {
  selectLanguage(switchBtns[0]!.dataset.pick ?? "en", false);
  switchBtns.forEach((b) => b.addEventListener("click", () => selectLanguage(b.dataset.pick ?? "", true)));
  // keyboard: arrows move between languages inside the group
  switchBtns.forEach((b, i) =>
    b.addEventListener("keydown", (e) => {
      const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const next = switchBtns[(i + step + switchBtns.length) % switchBtns.length]!;
      next.focus();
      selectLanguage(next.dataset.pick ?? "", true);
    }),
  );
  // hero self-names open the panel of that language
  document.querySelectorAll<HTMLAnchorElement>(".hero__name[data-pick]").forEach((a) =>
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const code = a.dataset.pick ?? "";
      selectLanguage(code, true);
      document.getElementById("languages")?.scrollIntoView({ behavior: reduceMotion.matches ? "auto" : "smooth" });
      const btn = switchBtns.find((b) => b.dataset.pick === code);
      btn?.focus({ preventScroll: true });
    }),
  );
}

/* ---------- mobile menu ---------- */
const menu = document.querySelector<HTMLElement>("[data-menu]");
const openBtn = document.querySelector<HTMLButtonElement>("[data-menu-open]");
const closeBtn = document.querySelector<HTMLButtonElement>("[data-menu-close]");

function focusables(el: HTMLElement): HTMLElement[] {
  return Array.from(el.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"));
}
function setMenu(open: boolean): void {
  if (!menu || !openBtn) return;
  menu.hidden = !open;
  openBtn.setAttribute("aria-expanded", String(open));
  root.classList.toggle("menu-open", open);
  if (open) focusables(menu)[0]?.focus();
  else openBtn.focus();
}
if (menu && openBtn && closeBtn) {
  openBtn.addEventListener("click", () => setMenu(true));
  closeBtn.addEventListener("click", () => setMenu(false));
  menu.querySelectorAll<HTMLAnchorElement>(".mobile-menu__link").forEach((a) =>
    a.addEventListener("click", () => {
      menu.hidden = true;
      openBtn.setAttribute("aria-expanded", "false");
      root.classList.remove("menu-open");
    }),
  );
  document.addEventListener("keydown", (e) => {
    if (menu.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); setMenu(false); return; }
    if (e.key !== "Tab") return;
    const items = focusables(menu);
    const first = items[0], last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  window.matchMedia("(min-width: 64em)").addEventListener("change", (m) => { if (m.matches && !menu.hidden) setMenu(false); });
}

/* ---------- header line, action bar, active nav ---------- */
const header = document.querySelector<HTMLElement>("[data-header]");
const hero = document.getElementById("hero");
const bar = document.querySelector<HTMLElement>("[data-action-bar]");
const footer = document.querySelector<HTMLElement>(".site-footer");

if ("IntersectionObserver" in window) {
  let heroVisible = true;
  let footerVisible = false;
  const syncBar = () => bar?.classList.toggle("is-shown", !heroVisible && !footerVisible);
  if (hero) {
    new IntersectionObserver(([e]) => {
      heroVisible = !!e?.isIntersecting;
      header?.classList.toggle("is-scrolled", !heroVisible || window.scrollY > 8);
      syncBar();
    }, { rootMargin: "-40% 0px 0px 0px" }).observe(hero);
  }
  if (footer) {
    new IntersectionObserver(([e]) => { footerVisible = !!e?.isIntersecting; syncBar(); }).observe(footer);
  }
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-nav]"));
  const spy = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => {
        const on = a.getAttribute("href") === `#${e.target.id}`;
        if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
    }
  }, { rootMargin: "-45% 0px -50% 0px" });
  ["hero", ...links.map((a) => a.getAttribute("href")?.slice(1) ?? "")].forEach((id) => {
    const el = id ? document.getElementById(id) : null;
    if (el) spy.observe(el);
  });
}
window.addEventListener("scroll", () => header?.classList.toggle("is-scrolled", window.scrollY > 8), { passive: true });

/* ---------- format track: fill once when visible ---------- */
const track = document.querySelector<HTMLElement>("[data-track]");
if (track) {
  if (reduceMotion.matches || !("IntersectionObserver" in window)) track.classList.add("is-filled");
  else {
    const io = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) { track.classList.add("is-filled"); io.disconnect(); }
    }, { threshold: 0.4 });
    io.observe(track);
  }
}

export {};
