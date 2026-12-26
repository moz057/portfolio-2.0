// The colour picker, on every page.
// Loaded in the head so the saved colour is there before the page is drawn.
(() => {
  "use strict";
  const root = document.documentElement;
  const looks = { white: "#FFFFFF", black: "#0E0E0E" };
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} },
  };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  let look = looks[store.get("look")] ? store.get("look") : "black"; // the colour people see first
  // Animation follows the device setting. "on" may be saved from an earlier version that had a button.
  const moves = store.get("motion") === "on" || !reduce.matches;

  function apply() {
    root.dataset.look = look;
    root.classList.toggle("moves", moves);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", looks[look]);
    document.querySelectorAll(".looks [data-look]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.look === look));
    dispatchEvent(new Event("lookchange"));
  }

  // The new colour spreads out from the button. Without animation it simply changes.
  let change = null;
  function pick(name, button) {
    if (name === look) return;
    look = name;
    store.set("look", name);
    if (!moves || !document.startViewTransition) return apply();
    const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    root.style.setProperty("--from", `${x}px ${y}px`);
    root.style.setProperty("--far", Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + "px");
    root.classList.add("recolour");
    const mine = change = document.startViewTransition(apply);
    mine.ready.catch(() => {}); // pressed again before it finished
    mine.finished.finally(() => { if (change === mine) root.classList.remove("recolour"); });
  }

  // The opening plays when someone arrives on the home page, not each time they come
  // back to it. Refreshing plays it again. main.js draws it; this covers the page until then.
  let seen = false;
  try { seen = sessionStorage.getItem("opened"); sessionStorage.setItem("opened", "yes"); } catch {}
  const fresh = !seen || performance.getEntriesByType("navigation")[0]?.type === "reload";
  const opening = document.currentScript.dataset.opening; // only index.html asks for it
  if (moves && opening != null && (fresh || opening === "always") && !location.hash) {
    root.classList.add("opening", "covered");
    setTimeout(() => { if (root.classList.contains("covered")) root.classList.remove("opening", "covered"); }, 4000); // in case main.js never starts
  }

  root.classList.add("js");
  apply();

  addEventListener("DOMContentLoaded", () => {
    const bar = document.createElement("div");
    bar.className = "looks";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Page colour");
    // Phones have one small button that switches to the other colour.
    const other = document.createElement("button");
    other.type = "button";
    other.className = "other";
    other.setAttribute("aria-label", "Switch between black and white");
    other.addEventListener("click", () => pick(look === "black" ? "white" : "black", other));
    for (const name of Object.keys(looks)) {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.look = name;
      button.title = name[0].toUpperCase() + name.slice(1);
      button.setAttribute("aria-label", button.title + " background");
      button.addEventListener("click", () => pick(name, button));
      bar.append(button);
    }
    bar.append(other);
    document.body.append(bar);
    apply();
  });
})();
