/**
 * alive-menu: one glass pill that moves along the menu with you.
 *
 * It rests behind the current page, stretches to the link you point at or press,
 * front edge first, and goes home when you leave.
 *
 * This file only measures. The look lives in alive-menu.css.
 */
export function aliveMenu(root: HTMLElement, items = "a[href], button") {
  // Only decoration: a browser without this keeps the menu it had.
  if (!("ResizeObserver" in window)) return () => {};
  root.dataset.aliveMenu ??= "";
  const pill = document.createElement("i");
  pill.dataset.alivePill = "";
  pill.ariaHidden = "true";
  root.append(pill);

  const itemFrom = (target: EventTarget | null) => {
    const el = target instanceof Element ? target.closest<HTMLElement>(items) : null;
    return el && root.contains(el) ? el : null;
  };
  const home = () => [...root.querySelectorAll<HTMLElement>(items)].find((el) => el.matches('[aria-current]:not([aria-current="false"])')) ?? null;
  const box = (el: HTMLElement) => {
    let [x, y] = [0, 0];
    for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) [x, y] = [x + n.offsetLeft, y + n.offsetTop];
    return [x, y, x + el.offsetWidth, y + el.offsetHeight];
  };

  let was = [0, 0, 0, 0];
  let on = false;
  let landing = 0;
  const go = (el: HTMLElement | null, still = !on) => {
    on = !!el?.offsetWidth;
    pill.toggleAttribute("data-on", on);
    if (!el || !on) return;
    const now = box(el);
    if (now.every((edge, i) => edge === was[i])) return;
    pill.toggleAttribute("data-still", still);
    // The side it travels toward leads, and the other one catches up: that is the stretch.
    pill.toggleAttribute("data-left", now[0] < was[0]);
    pill.toggleAttribute("data-up", now[1] < was[1]);
    pill.toggleAttribute("data-moving", !still);
    ["left", "top", "right", "bottom"].forEach((edge, i) => pill.style.setProperty(`--pill-${edge}`, `${now[i]}px`));
    void pill.offsetWidth;
    pill.removeAttribute("data-still");
    clearTimeout(landing);
    landing = window.setTimeout(() => pill.removeAttribute("data-moving"), 260);
    was = now;
  };

  let chosen: HTMLElement | null = null; // pressed, while its page is on the way
  let waiting = 0;
  const rest = (still?: boolean) => go(chosen ?? home(), still);
  const forget = () => {
    clearTimeout(waiting);
    chosen = null;
    rest();
  };

  const off = new AbortController();
  const { signal } = off;
  root.addEventListener("pointerover", (e) => { const el = itemFrom(e.target); if (el) go(el); else if ((e.target as Element).closest("a, button")) rest(); }, { signal });
  root.addEventListener("pointerleave", () => rest(), { signal });
  root.addEventListener("focusin", (e) => { const el = itemFrom(e.target); if (el?.matches(":focus-visible")) go(el); }, { signal });
  root.addEventListener("focusout", () => rest(), { signal });
  root.addEventListener("click", (e) => {
    const el = itemFrom(e.target);
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    chosen = el;
    go(el);
    clearTimeout(waiting);
    waiting = window.setTimeout(forget, el.getAttribute("href")?.includes("#") ? 900 : 8000);
  }, { signal });
  window.addEventListener("pageshow", forget, { signal });
  document.fonts?.addEventListener("loadingdone", () => rest(true), { signal });

  const marks = new MutationObserver(forget);
  marks.observe(root, { subtree: true, attributeFilter: ["aria-current"] });
  // Opening the phone menu gives the pill a place to be.
  const room = new ResizeObserver(() => rest(true));
  room.observe(root);

  return () => {
    off.abort();
    marks.disconnect();
    room.disconnect();
    clearTimeout(waiting);
    clearTimeout(landing);
    pill.remove();
  };
}
