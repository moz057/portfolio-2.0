(() => {
  "use strict";
  const site = window.CONTENT;
  if (!site) return;

  const root = document.documentElement;
  const $ = (q) => document.querySelector(q);
  const wide = matchMedia("(min-width: 760px)");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  const moving = () => root.classList.contains("moves");
  const scrolled = [];
  let queued = 0;

  // Builds an element: el("a", { class: "plain", href: "..." }, "Text", child)
  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) if (value != null && value !== false) node.setAttribute(key, value);
    node.append(...children.filter((child) => child != null && child !== ""));
    return node;
  }

  // Phones get the small file, wider screens the large one.
  function picture(image, { lazy = true, alt = image.alt } = {}) {
    const small = image.small || image.large;
    const img = el("img", { alt: alt || "", loading: lazy ? "lazy" : "eager", decoding: "async", draggable: "false" });
    img.src = image.large;
    if (small === image.large) return img;
    const box = el("picture", {}, el("source", { media: "(max-width: 759px), (max-height: 520px)", srcset: small }), img);
    box.style.display = "contents";
    return box;
  }

  const address = (project) => "project.html?p=" + encodeURIComponent(project.id);
  const outside = (label, url, cls) => el("a", { class: cls, href: url, target: "_blank", rel: "noopener" }, label);

  // Fades in once, when first scrolled to. A picture that is still loading waits for its file.
  const watcher = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      watcher.unobserve(target);
      const show = () => target.classList.add("seen"), img = target.matches(".waits") && target.querySelector("img");
      if (!img || img.complete) show();
      else for (const type of ["load", "error"]) img.addEventListener(type, show, { once: true });
    }
  }, { rootMargin: "0px 0px -8% 0px" });
  // Pictures fade without moving.
  function reveal(node) { node.classList.add("waits"); watcher.observe(node); }
  // Words and buttons fade in with a slight lift, one after another within their group.
  function arrive(nodes) {
    const groups = new Map();
    for (const node of nodes) {
      const i = groups.get(node.parentNode) || 0;
      groups.set(node.parentNode, i + 1);
      node.style.setProperty("--i", i);
      node.classList.add("arrives");
      watcher.observe(node);
    }
  }

  document.querySelectorAll("[data-logo]").forEach((node) => (node.textContent = site.logo));

  /* ---------- Home ---------- */
  function home() {
    const { about } = site, projects = site.projects.slice(0, 3); // the rest are on the projects page
    $("[data-hero-name]").textContent = site.name;
    const { hero = {} } = site;
    for (const key of ["status", "line"]) {
      const node = $(`[data-hero-${key}]`);
      node.textContent = hero[key] || "";
      node.hidden = !hero[key];
    }
    const github = $("[data-hero-github]");
    if (hero.github) github.href = hero.github; else github.remove();
    $("[data-about-work]").textContent = about.work || "";
    $("[data-about]").textContent = about.text;
    $("[data-about]").hidden = !about.text;
    if (about.photo) $(".about").append(el("div", { class: "about-photo" }, picture(about.photo)));
    if (!projects.length) document.querySelectorAll('.work, [href="#work"], [href="projects.html"]').forEach((node) => node.remove());
    const list = $(".projects") || el("div");
    list.replaceChildren(...projects.map((item, i) => {
      const shot = el("a", { class: "shot", href: address(item), "data-id": item.id, tabindex: "-1", draggable: "false" },
        picture(i === 1 ? item.images.phone : item.images.desktop, { lazy: i > 0, alt: "Open " + item.name }));
      const words = el("div", { class: "project-words" },
        el("h3", {}, item.name),
        el("p", {}, item.summary),
        el("p", { class: "go" },
          el("a", { class: "plain", href: address(item), "data-id": item.id, "aria-label": "View project: " + item.name }, "View project"),
          item.live ? outside("Open live site", item.live, "plain") : null));
      const card = el("article", { class: i === 0 ? "project-1" : i === 1 ? "project-2" : "project-n" }, shot, words);
      if (item.id !== cameFrom()) reveal(shot);
      return card;
    }));

    if (!cameFrom() && !location.hash && scrollY < 40) rise($("[data-hero-name]"));
    fill($("[data-about-work]"));
    leave($(".hero"), $(".hero-words"));
    // Projects that sit side by side share one stop on the rail.
    const rows = [];
    [...list.children].forEach((card, i) => {
      const end = card.offsetTop + card.offsetHeight, row = rows.at(-1);
      if (row && Math.abs(row.end - end) < 4) { row.names.push(projects[i].name); if (card.offsetTop < row.card.offsetTop) row.card = card; }
      else rows.push({ card, end, names: [projects[i].name] });
    });
    rail([[$(".hero"), "the top"], ...rows.map((row) => [row.card, row.names.join(" and ")]), [$(".about"), "What I make"], [$(".contact"), "Message me"]]);
  }

  /* ---------- Animation ---------- */
  // Everything here only runs while <html> has the class "moves" (see look.js).

  // Things tied to the scroll position. Each gets how far it has come up the screen,
  // from 0 (just entering at the bottom) to 1 (gone past the top).
  function onScroll(node, run) { if (node) scrolled.push({ node, run }); }
  function update() {
    queued = 0;
    for (const { node, run } of scrolled) {
      if (!moving()) { run(null); continue; }
      let top = -scrollY, n = node; // measured without transforms
      for (top = -scrollY; n; n = n.offsetParent) top += n.offsetTop;
      const h = node.offsetHeight;
      if (top < innerHeight * 1.3 && top + h > -innerHeight * .3) run(Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight + h))), top, h);
    }
  }
  const between = (v, from, to) => Math.min(1, Math.max(0, (v - from) / (to - from)));

  // A sentence darkens word by word as it is scrolled to.
  function fill(node) {
    const words = split(node);
    onScroll(node, (p, top, h) => {
      const t = p === null ? 1 : between(top + h / 2, innerHeight * .92, innerHeight * .5);
      words.forEach((word, i) => (word.style.opacity = t === 1 ? "" : (.15 + .85 * between(t * (words.length + 3), i, i + 3)).toFixed(3)));
    });
  }
  // The first words fade out as they are scrolled away.
  function leave(section, words) {
    onScroll(section, (p, top, h) => {
      const left = p === null ? 1 : 1 - between(scrollY / h, .12, .55);
      words.style.opacity = left.toFixed(3);
      words.style.pointerEvents = left < .1 ? "none" : ""; // nothing to press where nothing shows
    });
  }
  // Words come up from behind their own baseline, once.
  function rise(node) {
    if (!node) return;
    split(node).forEach((word, i) => word.style.setProperty("--i", i));
    node.classList.add("rises");
    watcher.observe(node);
  }
  function split(node) {
    const words = [];
    const parts = node.textContent.trim().split(/\s+/).map((text) => {
      const inner = el("span", {}, text);
      words.push(inner);
      return el("span", { class: "word" }, inner);
    });
    node.replaceChildren(...parts.flatMap((part, i) => (i ? [" ", part] : [part])));
    return words;
  }

  // The dots in the hero. There is nothing to see until the cursor is there: then dots
  // fade in around it and swell close in. They keep clear of the words, and pointing
  // at words lets them fade out. Pressing sends out ripples. Touch screens
  // have no cursor, so there the dots roam by themselves and follow the finger.
  function dotSwell(canvas) {
    const hero = canvas.parentNode, pen = canvas.getContext("2d"), gap = 16, calm = 2600, sizes = new Map(); // calm: how long a ripple lasts
    let words = [], rings = [], measured = 0, touched = 0, nextRing = 3500, w = 0, h = 0, ink = "", loop = 0;
    let cx = -9999, cy = -9999; // the cursor, in window coordinates

    function build() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      ink = getComputedStyle(hero).color;
      measured = 0;
      wake();
    }
    // One tight box around the letters of each line: left, right, top, bottom.
    function measure(now, box) {
      measured = now;
      words = [];
      for (const node of hero.querySelectorAll("h1, p, .button")) {
        if (!node.offsetHeight) continue;
        const add = (l, r, t, b) => words.push([l - box.left, r - box.left, t - box.top, b - box.top]);
        if (node.matches(".button")) { const r = node.getBoundingClientRect(); add(r.left, r.right, r.top, r.bottom); continue; }
        pen.font = getComputedStyle(node).font;
        const ink = pen.measureText(node.textContent);
        const over = ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent, under = ink.fontBoundingBoxDescent - ink.actualBoundingBoxDescent;
        const split = node.querySelectorAll(".word > span"), lines = [], range = document.createRange();
        for (const part of split.length ? split : [node]) {
          range.selectNodeContents(part);
          for (const r of range.getClientRects()) {
            const line = lines.find((other) => Math.abs(other.top - r.top) < r.height / 2);
            if (line) { line.left = Math.min(line.left, r.left); line.right = Math.max(line.right, r.right); }
            else lines.push({ left: r.left, right: r.right, top: r.top, bottom: r.bottom });
          }
        }
        const before = node.matches(".status") ? 29 : 0; // the status has its own dot in front
        for (const r of lines) add(r.left - before, r.right, r.top + over, r.bottom - under);
      }
    }
    // How many pixels a spot is from the nearest words.
    const away = (x, y) => Math.min(...words.map(([l, r, t, b]) => Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - b))));

    function draw(now) {
      loop = 0;
      if (!canvas.isConnected) return;
      const box = canvas.getBoundingClientRect();
      pen.clearRect(0, 0, w, h);
      if (box.bottom < 0) { sizes.clear(); rings = []; return; }
      if (now - measured > 200) measure(now, box);
      let x = cx - box.left, y = cy - box.top;
      const roams = !mouse.matches && moving() && now > touched;
      if (roams) {
        const t = now / 1000;
        x = w * (.5 + .44 * Math.sin(t * .9)); y = h * (.5 + .46 * Math.sin(t * .57 + 1.2));
        if (now > nextRing && away(x, y) > 30) { rings.push({ x, y, start: now }); nextRing = now + 4200; }
      }
      const reach = wide.matches ? 220 : 160, small = .8, big = 6;
      const cells = (x0, x1, y0, y1, run) => {
        for (let i = Math.max(0, Math.floor(x0 / gap)); i <= Math.min(w, x1) / gap; i++) for (let j = Math.max(0, Math.floor(y0 / gap)); j <= Math.min(h, y1) / gap; j++) run(i + "," + j, i * gap + gap / 2, j * gap + gap / 2);
      };

      const goals = new Map(), strength = y < 0 || y > h ? 0 : between(away(x, y), 0, 14);
      if (strength > 0) cells(x - reach, x + reach, y - reach, y + reach, (key, px, py) => {
        const n = 1 - Math.hypot(px - x, py - y) / reach;
        if (n > 0) goals.set(key, n * strength);
      });
      let busy = roams;
      const shown = new Map();
      for (const key of goals.keys()) if (!sizes.has(key)) sizes.set(key, 0);
      for (const [key, was] of sizes) {
        const goal = goals.get(key) || 0;
        const s = moving() ? was + (goal - was) * .18 : goal;
        if (Math.abs(goal - s) > .004) busy = true;
        if (s < .006 && !goal) { sizes.delete(key); continue; }
        sizes.set(key, s);
        shown.set(key, s);
      }
      // Each press is a drop in water: a few waves one behind the other, spreading, slowing
      // down and flattening out. "lift" is the height of the water at a dot, and the dots
      // lean with the slope, so they sway as a wave goes by. Drops that meet add up.
      rings = rings.filter((ring) => now - ring.start < calm);
      const water = new Map();
      for (const ring of rings) {
        const age = Math.max(0, now - ring.start) / calm, front = (1 - (1 - age) ** 1.7) * (wide.matches ? 640 : 460), length = 58 + 26 * age;
        cells(ring.x - front - 40, ring.x + front + 40, ring.y - front - 40, ring.y + front + 40, (key, px, py) => {
          const dx = px - ring.x, dy = py - ring.y, d = Math.hypot(dx, dy) || 1, behind = front - d;
          const height = (behind < 0 ? Math.exp(-((behind / 20) ** 2)) : Math.exp(-behind / (length * 2.2))) * (1 - age) ** .8 / Math.sqrt(1 + d / 700);
          if (height < .01) return;
          const turn = behind / length * 6.2832, lean = Math.sin(turn) * height * 7 / d;
          const at = water.get(key) || { lift: 0, x: 0, y: 0 };
          at.lift += Math.cos(turn) * height; at.x += dx * lean; at.y += dy * lean;
          water.set(key, at);
        });
        busy = true;
      }
      for (const [key, { lift }] of water) {
        const under = shown.get(key) || 0; // dots already there swell on a crest and shrink in a dip
        shown.set(key, Math.max(0, Math.min(1, Math.max(under * (1 + lift * .8), Math.max(0, lift) ** .75))));
      }

      pen.fillStyle = ink;
      for (const [key, value] of shown) {
        const [i, j] = key.split(","), sway = water.get(key), px = i * gap + gap / 2 + (sway?.x || 0), py = j * gap + gap / 2 + (sway?.y || 0);
        const s = value * between(h - py, 0, 60), n = between(s, .4, .97), swell = n * n * (3 - 2 * n);
        // Next to the words a dot shrinks to fit, so it comes close but never touches.
        const r = Math.min(small + swell * (big - small), away(px, py) - 4);
        if (r < .4) continue;
        pen.globalAlpha = Math.min(.92, s * 1.1);
        pen.beginPath();
        pen.arc(px, py, r, 0, 6.2832);
        pen.fill();
      }
      if (busy) wake();
    }
    const wake = () => { if (!loop) loop = requestAnimationFrame(draw); };
    const follow = (e) => { cx = e.clientX; cy = e.clientY; wake(); };
    const leave = () => { cx = cy = -9999; wake(); };

    new ResizeObserver(build).observe(canvas);
    addEventListener("lookchange", build);
    addEventListener("scroll", wake, { passive: true });
    hero.addEventListener("pointerdown", (e) => {
      if (!moving()) return;
      const box = canvas.getBoundingClientRect();
      rings.push({ x: e.clientX - box.left, y: e.clientY - box.top, start: performance.now() });
      wake();
    });
    if (mouse.matches) {
      addEventListener("pointermove", follow, { passive: true });
      root.addEventListener("pointerleave", leave);
    } else {
      const touch = (e) => { touched = Infinity; follow(e.touches[0]); };
      const lift = () => { touched = performance.now() + 500; leave(); };
      addEventListener("touchstart", touch, { passive: true });
      addEventListener("touchmove", touch, { passive: true });
      addEventListener("touchend", lift, { passive: true });
      addEventListener("touchcancel", lift, { passive: true });
    }
    build();
  }

  // The flowing shape, used by the footer and the opening. u and v are the spot, t is time;
  // it answers how bright the shape is there. One thick curve folds over itself and a
  // second one crosses it.
  function shape(u, v, t) {
    const lean = u + .75 * v;
    const a = v - .46 * Math.sin(lean * 1.55 + t * .22) - .16 * Math.sin(lean * 3.1 - t * .17);
    const b = v + .5 * Math.sin(u * 1.05 - .9 * v + t * .13 + 1.1);
    const thick = .3 + .16 * Math.sin(u * .9 - t * .19);
    return Math.exp(-((a / thick) ** 2)) + .62 * Math.exp(-((b / .2) ** 2)) * (.5 + .5 * Math.sin(u * 1.3 + t * .11));
  }

  // The opening: the flow fills the screen, speeds up, is pulled into the middle and
  // bursts, and the burst opens onto the page. Any press, key or scroll skips to the burst.
  function opening() {
    if (!root.classList.contains("opening")) return;
    const canvas = el("canvas", { class: "opening-flow", "aria-hidden": "true" }), pen = canvas.getContext("2d");
    document.body.append(canvas);
    const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(1.5, devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gap = Math.max(9, Math.sqrt(w * h / 5200)), mx = w / 2, my = h / 2, corner = Math.hypot(mx, my), wideness = Math.max(3.2, w / h * 2);
    const build = 1700, burst = 1100, light = "#F2F2F0";
    const any = Math.random, sparks = Array.from({ length: 170 }, () => ({ a: any() * 6.2832, far: .5 + any() ** 2 * 1.1, r: gap * (.16 + .5 * any()) }));
    let start = 0, open = false;

    const dot = (x, y, r) => { pen.moveTo(x + r, y); pen.arc(x, y, r, 0, 6.2832); };
    const grid = (run) => { for (let y = (my % gap) - gap; y < h + gap; y += gap) for (let x = (mx % gap) - gap; x < w + gap; x += gap) run(x, y, Math.hypot(x - mx, y - my)); };

    function gather(p) {
      const t = 20 + p * 2 + 46 * p ** 3.4; // time itself speeds up
      const pull = between(p, .74, 1), ease = pull * pull * (3 - 2 * pull);
      const edge = corner * 1.25 * (1 - ease) + gap * 3.5, begin = between(p, 0, .16);
      pen.fillStyle = "#000"; pen.fillRect(0, 0, w, h);
      pen.fillStyle = light; pen.beginPath();
      grid((x, y, d) => {
        const spin = ease * 2.4 * (1 - d / corner), dx = x - mx, dy = y - my, zoom = 1 + ease * 1.4;
        const sx = (dx * Math.cos(spin) - dy * Math.sin(spin)) * zoom, sy = (dx * Math.sin(spin) + dy * Math.cos(spin)) * zoom;
        const inside = between(edge - d, 0, edge * .45 + 1);
        const n = shape(sx / w * wideness, sy / my * 1.15, t) * inside * begin + ease * 1.3 * Math.exp(-((d / (edge * .5)) ** 2));
        const r = Math.min(1, n) * gap * .62;
        if (r > .5) dot(x, y, r);
      });
      pen.fill();
    }

    function explode(p) {
      const out = 1 - (1 - p) ** 2.6, band = corner * .24, front = out * (corner + band * 1.6);
      pen.globalCompositeOperation = "source-over";
      pen.fillStyle = "#000"; pen.fillRect(0, 0, w, h);
      // Behind the front, holes grow until the black is gone.
      pen.globalCompositeOperation = "destination-out";
      pen.beginPath();
      const clear = Math.max(0, front - band * 1.3);
      if (clear) dot(mx, my, clear);
      grid((x, y, d) => { if (d < front && d > clear - gap) dot(x, y, gap * .76 * between(front - d, 0, band * 1.2)); });
      pen.fill();
      // The front itself: a ring of large dots pushed outwards, with sparks ahead of it.
      pen.globalCompositeOperation = "source-over";
      pen.fillStyle = light; pen.beginPath();
      const fade = 1 - p * .55;
      grid((x, y, d) => {
        const n = 1 - Math.abs(d - front - band * .15) / (band * .6);
        if (n > 0 && d) { const push = 1 + n * gap * .8 / d; dot(mx + (x - mx) * push, my + (y - my) * push, n * n * (3 - 2 * n) * gap * .62 * fade); }
      });
      for (const s of sparks) { const d = out * corner * s.far * 1.5, r = s.r * (1 - p) * 1.6; if (d > front - band * .3 && r > .3) dot(mx + Math.cos(s.a) * d, my + Math.sin(s.a) * d, r); }
      pen.fill();
    }

    function draw(now) {
      if (!canvas.isConnected) return;
      start ||= now;
      const age = now - start;
      if (age < build) gather(age / build);
      else if (age < build + burst) {
        explode((age - build) / burst);
        if (!open && age > build + 180) { open = true; root.classList.remove("opening"); }
      } else return done();
      requestAnimationFrame(draw);
    }
    function done() { root.classList.remove("opening"); canvas.remove(); for (const type of skips) removeEventListener(type, skip); }
    const skips = ["pointerdown", "keydown", "wheel", "touchmove"];
    const skip = () => { if (start) start = Math.min(start, performance.now() - build); };
    for (const type of skips) addEventListener(type, skip, { passive: true });
    canvas.style.pointerEvents = "none";
    gather(0);
    root.classList.remove("covered");
    requestAnimationFrame(draw);
  }

  // The flowing band in the footer: a halftone, so each dot's size is how bright
  // the shape is at that spot. It drifts slowly and bulges towards the cursor.
  function flow(canvas) {
    const pen = canvas.getContext("2d");
    let w = 0, h = 0, gap = 11, loop = 0, last = 0, seen = false, mx = 0, my = 0, pull = 0, aim = 0;
    function build() {
      const dpr = Math.min(2, devicePixelRatio || 1);
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      pen.setTransform(dpr, 0, 0, dpr, 0, 0);
      gap = wide.matches ? 11 : 22 / 3;
      paint(last);
      wake();
    }
    function paint(now) {
      const t = now / 1000 * 1.7 + 20, size = h * .5, ratio = w / h;
      pen.clearRect(0, 0, w, h);
      pen.fillStyle = getComputedStyle(canvas).color;
      pen.beginPath();
      for (let y = 0; y < h + gap; y += gap) {
        const v = y / size - 1, fade = between(1 - Math.abs(v), .02, .5);
        if (!fade) continue;
        for (let x = 0; x < w + gap; x += gap) {
          const u = (x / w - .5) * Math.max(3.2, ratio * 2);
          let n = shape(u, v, t);
          if (pull > .01) n += pull * .8 * Math.exp(-(((x - mx) ** 2 + (y - my) ** 2) / (size * size * .22)));
          const r = Math.min(1, n * fade * (2 - fade)) * gap * .61;
          if (r < .45) continue;
          pen.moveTo(x + r, y);
          pen.arc(x, y, r, 0, 6.2832);
        }
      }
      pen.fill();
    }
    function draw(now) {
      loop = 0;
      if (!canvas.isConnected || !seen) return;
      if (now - last > 30) { last = now; pull += (aim - pull) * .12; paint(now); }
      wake();
    }
    const wake = () => { if (!loop && seen && moving()) loop = requestAnimationFrame(draw); };
    new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; wake(); }).observe(canvas);
    new ResizeObserver(build).observe(canvas);
    canvas.addEventListener("pointermove", (e) => { mx = e.offsetX; my = e.offsetY; aim = 1; });
    canvas.addEventListener("pointerleave", () => (aim = 0));
    build();
  }

  /* ---------- Menu ---------- */
  // Pictures made of dots, 11 by 11. "#" is a lit dot.
  const icons = {
    home: "........... .....#..... ....###.... ...#####... ..#######.. .#########. ..#.....#.. ..#.###.#.. ..#.#.#.#.. ..###.###.. ...........",
    projects: "........... .####.####. .#..#.#..#. .#..#.#..#. .####.####. ........... .####.####. .#..#.#..#. .#..#.#..#. .####.####. ...........",
    about: "........... ....###.... ...#...#... ...#...#... ....###.... ........... ...#####... ..#.....#.. .#.......#. .#########. ...........",
    contact: "........... ........... ..#######.. .#.......#. .#.#.#.#.#. .#.......#. ..#######.. ....#...... ...#....... ........... ...........",
  };
  function dotIcon(kind) {
    const make = (tag, attrs) => { const node = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const key in attrs) node.setAttribute(key, attrs[key]); return node; };
    const svg = make("svg", { viewBox: "0 0 110 110", class: "dot-icon", "aria-hidden": "true" });
    for (let i = 0; i < 121; i++) {
      const x = i % 11, y = Math.floor(i / 11);
      const far = Math.hypot(x - 5, y - 5), stray = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const dot = make("circle", { cx: x * 10 + 5, cy: y * 10 + 5, r: 3.9 });
      if (far > 5.2 && stray > .45) dot.setAttribute("class", "gone"); // a ragged edge
      dot.style.setProperty("--d", Math.round(far * 28) + "ms");
      svg.append(dot);
    }
    svg.show = (name) => [...icons[name].replaceAll(" ", "")].forEach((mark, i) => svg.children[i].classList.toggle("on", mark === "#"));
    svg.show(kind);
    return svg;
  }

  // Opens from the top left corner, over the page.
  let closeMenu = () => {};
  const menuOpen = () => root.classList.contains("menu-open");
  function menu() {
    const here = document.body.dataset.page, { contact } = site;
    const pages = [["home", "Home", "index.html"], ["projects", "Projects", "projects.html"], ["about", "About", "about.html"], ["contact", "Contact", "contact.html"]];
    const resting = here === "project" ? "projects" : here;
    const icon = dotIcon(resting);
    const links = pages.map(([key, label, href]) => {
      const link = el("a", { href, "aria-current": key === here ? "page" : null }, label);
      for (const type of ["pointerenter", "focus"]) link.addEventListener(type, () => icon.show(key));
      for (const type of ["pointerleave", "blur"]) link.addEventListener(type, () => icon.show(resting));
      return link;
    });
    const panel = el("div", { class: "menu", id: "menu", role: "region", "aria-label": "Menu" },
      el("div", { class: "menu-main" }, icon,
        el("nav", { "aria-label": "Menu" }, ...links),
        el("p", {}, el("span", {}, "Email me"), el("a", { href: "mailto:" + contact.email }, contact.email))));

    const button = el("button", { class: "menu-button", type: "button", "aria-expanded": "false", "aria-controls": "menu" }, el("i"), el("i"), el("i"));
    function set(open) {
      // Keeps the page from jumping sideways when its scroll bar goes away.
      document.body.style.paddingRight = open ? innerWidth - root.clientWidth + "px" : "";
      root.classList.toggle("menu-open", open);
      button.setAttribute("aria-expanded", open);
      button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      for (const node of document.querySelectorAll("main, .contact, .rail")) node.inert = open;
      if (open) panel.scrollTop = 0;
    }
    closeMenu = () => set(false);
    button.addEventListener("click", () => set(!menuOpen()));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && menuOpen()) { set(false); button.focus(); } });
    // Pressing beside the card closes the menu, and so does a link to the page you are already on.
    panel.addEventListener("click", (e) => {
      if (e.target === panel) set(false);
      if (e.target.closest("[aria-current]")) { e.preventDefault(); set(false); scrollTo(0, 0); }
    });
    $(".bar").prepend(button);
    $(".bar").after(panel);
    set(false);
  }

  /* ---------- Scroll rail ---------- */
  // The line of dots down the left: one per section. The line fills as you scroll,
  // and the dot for the section you are in swells.
  function rail(stops) {
    stops = stops.filter(([node]) => node);
    const buttons = stops.map(([node, label]) => {
      const button = el("button", { type: "button", "aria-label": "Go to " + label }, el("span", { class: "rail-label", "aria-hidden": "true" }, label));
      button.addEventListener("click", () => {
        const top = node === stops[0][0] ? 0 : place(node) - $(".bar").offsetHeight - 32;
        scrollTo({ top, behavior: moving() ? "smooth" : "auto" });
      });
      return button;
    });
    const nav = el("nav", { class: "rail", "aria-label": "Sections on this page" },
      el("div", { class: "rail-stops" }, ...buttons));
    $("main").before(nav);
    const place = (node) => { let y = 0; for (let n = node; n; n = n.offsetParent) y += n.offsetTop; return y; };

    function follow() {
      const last = root.scrollHeight - innerHeight;
      const line = scrollY + innerHeight * .5;
      const tops = stops.map(([node], i) => (i ? Math.min(place(node), last + innerHeight * .5 - (stops.length - 1 - i) * 40) : 0));
      let now = 0;
      tops.forEach((top, i) => { if (line >= top - 1) now = i; });
      if (scrollY < 8) now = 0;
      buttons.forEach((button, i) => {
        if (i === now) button.setAttribute("aria-current", "true"); else button.removeAttribute("aria-current");
        const from = i ? tops[i] : innerHeight * .5;
        button.style.setProperty("--fill", i < buttons.length - 1 ? between(line, from, tops[i + 1]).toFixed(3) : 0);
      });
      $(".bar").style.setProperty("--read", last < 8 ? 0 : Math.min(1, scrollY / last).toFixed(4));
    }
    addEventListener("scroll", follow, { passive: true });
    new ResizeObserver(follow).observe(document.body);
    follow();
  }

  /* ---------- Projects page ---------- */
  function allProjects() {
    const rows = site.projects.map((item, i) => {
      const shot = el("a", { class: "shot", href: address(item), "data-id": item.id, tabindex: "-1", draggable: "false" },
        picture(item.images.desktop, { lazy: i > 0, alt: "Open " + item.name }));
      if (item.id !== cameFrom()) reveal(shot);
      return el("article", { class: "all-row" }, shot, el("div", { class: "project-words" },
        el("h2", {}, item.name),
        el("p", {}, item.summary),
        el("p", { class: "go" },
          el("a", { class: "plain", href: address(item), "data-id": item.id, "aria-label": "View project: " + item.name }, "View project"),
          item.live ? outside("Open live site", item.live, "plain") : null)));
    });
    $("[data-all]").replaceChildren(...rows);
    if (!cameFrom()) rise($(".all h1"));
    rail([[$(".all-top"), "the top"], ...rows.map((row, i) => [row, site.projects[i].name]), [$(".contact"), "Message me"]]);
  }

  /* ---------- Project page ---------- */
  function project() {
    const page = $(".project-page");
    const id = new URLSearchParams(location.search).get("p");
    const index = site.projects.findIndex((item) => item.id === id);
    const item = site.projects[index];

    if (!item) {
      document.title = "Project not found, " + site.name;
      page.replaceChildren(el("div", { class: "missing" },
        el("h1", {}, "Project not found"),
        el("p", {}, id ? `There is no project called “${id}”. The link may be old or mistyped.` : "This link does not name a project."),
        el("a", { class: "button", href: "projects.html" }, "See all projects")));
      return;
    }

    document.title = item.name + ", " + site.name;
    const { desktop, phone, closeup } = item.images;
    const main = el("div", { class: "project-main", "data-id": item.id }, picture(desktop, { lazy: false }));
    const links = [item.live && outside("Open live site", item.live, "button"), item.code && outside("See the code", item.code, "plain")].filter(Boolean);
    const more = [phone && el("div", { class: "shot-phone" }, picture(phone)), closeup && el("div", { class: "shot-closeup" }, picture(closeup))].filter(Boolean);
    more.forEach(reveal);
    const next = site.projects.length > 1 && site.projects[(index + 1) % site.projects.length];

    page.replaceChildren(
      el("div", { class: "project-top" }, el("h1", {}, item.name), el("p", {}, item.summary)),
      main,
      el("div", { class: "project-facts" },
        el("div", {}, el("h2", {}, "About the project"), el("p", {}, item.about)),
        item.role ? el("div", {}, el("h2", {}, "What I did"), el("p", {}, item.role)) : "",
        ...(links.length ? [el("div", { class: "links" }, ...links)] : [])),
      ...(more.length ? [el("div", { class: "project-more" }, ...more)] : []),
      ...(next ? [el("a", { class: "next", href: address(next) }, el("span", {}, "Next project"), el("strong", {}, next.name))] : []));
    rise(page.querySelector("h1"));
    rail([[page.querySelector(".project-top"), "the top"], [page.querySelector(".project-facts"), "About the project"], [page.querySelector(".project-more"), "More images"], [page.querySelector(".next"), "Next project"], [$(".contact"), "Message me"]]);
  }

  /* ---------- About me page ---------- */
  function aboutMe() {
    const { lead, make = [], also, photo } = site.about;
    $("[data-me-lead]").textContent = lead;
    $("[data-me-also]").textContent = also;
    $("[data-me-make]").replaceChildren(...make.map(({ name, text }) => el("div", {}, el("dt", {}, name), el("dd", {}, text))));
    if (photo) $(".me-top").append(el("div", { class: "about-photo" }, picture(photo, { lazy: false })));
    rise($(".me h1"));
    rail([[$(".me-top"), "the top"], [$(".me-make"), "What I make"], [$(".me-facts"), "Outside client work"], [$(".contact"), "Message me"]]);
  }

  /* ---------- Footer, on every page ---------- */
  function footer() {
    const { contact, links } = site;
    if (!$(".ask")) return;
    $("[data-instagram]").href = "https://ig.me/m/" + contact.instagram;
    $("[data-email]").href = "mailto:" + contact.email;
    $("[data-email]").textContent = contact.email;
    $("[data-phone]").href = "tel:" + contact.phoneLink;
    $("[data-phone]").textContent = contact.phone;
    if (links.length) {
      $("[data-links]").hidden = false;
      $("[data-links]").append(...links.map((link) => outside(link.label, link.url, "plain")));
    }
  }

  /* ---------- Moving between pages ---------- */
  // The id of the project page we just left, if any.
  function cameFrom() {
    try {
      const from = window.navigation?.activation?.from?.url;
      const url = from && new URL(from);
      return url && url.pathname.endsWith("project.html") ? url.searchParams.get("p") : null;
    } catch { return null; }
  }
  const name = (node) => { if (node) node.style.viewTransitionName = "shot"; };
  const clear = () => document.querySelectorAll("[data-id]").forEach((node) => (node.style.viewTransitionName = ""));
  const onScreen = (node) => { const r = node.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && getComputedStyle(node).visibility !== "hidden"; };
  const shotFor = (id) => [...document.querySelectorAll(".shot, .project-main")].find((node) => node.dataset.id === id && onScreen(node));

  let clicked = null;
  addEventListener("click", (e) => {
    const link = e.target.closest?.("a[data-id]");
    clicked = link && (link.matches(".shot") ? link : shotFor(link.dataset.id));
  });
  addEventListener("pageswap", (e) => {
    if (!e.viewTransition) return;
    clear();
    const to = e.activation?.entry?.url && new URL(e.activation.entry.url);
    if (document.body.dataset.page === "project") { if (to && !to.searchParams.has("p") && !menuOpen()) name($(".project-main")); }
    else if (!menuOpen()) name(clicked);
    e.viewTransition.finished.finally(clear);
  });
  addEventListener("pagereveal", (e) => {
    if (!e.viewTransition) return;
    if (document.body.dataset.page === "project") {
      const from = window.navigation?.activation?.from?.url;
      if (from && !new URL(from).pathname.endsWith("project.html")) name($(".project-main"));
    } else name(shotFor(cameFrom()));
    e.viewTransition.finished.finally(clear);
  });
  addEventListener("pageshow", (e) => { if (e.persisted) { clicked = null; clear(); closeMenu(); } });

  /* ---------- Start ---------- */
  opening();
  menu();
  if (document.body.dataset.page === "home") home();
  if (document.body.dataset.page === "projects") allProjects();
  if (document.body.dataset.page === "project") project();
  if (document.body.dataset.page === "contact") {
    rise($(".ct-title"));
    rail([[$(".ct-intro"), "the top"], [$(".ct-slab"), "Instagram"], [$(".ct-rows"), "Email and phone"]]);
  }
  if (document.body.dataset.page === "about") aboutMe();
  footer();
  arrive(document.querySelectorAll(".project-words > *, .about h2, .about-me, .about-more, .about-photo, .work-all .button, .me-lead, .me h2, .me dt, .me dd, .me-facts p, .me-facts .button, .project-top p, .project-facts > div, .next > *, .ct-lead, .ct-slab, .ct-row, .ct-links, .contact h2, .contact-ways > *"));
  if ($(".swell")) dotSwell($(".swell"));
  flow($(".flow"));
  reveal($(".flow"));
  const queue = () => { if (!queued) queued = requestAnimationFrame(update); };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  addEventListener("lookchange", queue);
  new ResizeObserver(queue).observe(document.body);
  update();
})();
