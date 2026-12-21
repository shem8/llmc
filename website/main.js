{
  const $ = (q) => document.querySelector(q);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pen = "#ffe14f", deep = "#0f2a21";

  // The opening: characters of code gather into words, and go back to being code.
  const canvas = $("#field"), ctx = canvas.getContext("2d");
  const phrases = [["what", "you meant"], ["why you", "chose it"], ["how it", "should work"]];
  const ease = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
  let width, height, ink, scenes = [], shapes = [], size, small;

  const layout = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ink = getComputedStyle(canvas).color;
    const narrow = width < 700;
    size = narrow ? 8 : 11;
    small = narrow ? 4.2 : 7.5;
    const advance = size * 0.62, row = size * 1.5;
    // Each phrase has its own code, flowing through columns like pages.
    const kinds = /("[^"]*"|`[^`]*`|\b\d+\b)|\b(export|function|const|return|if|else|for|of|new|type|interface|null|true|false|string|number|boolean)\b/g;
    const column = narrow ? 40 : 54, rows = Math.ceil(height / row);
    ctx.font = `500 ${size}px Recursive, monospace`;
    scenes = FIELD.map((text) => {
      const lines = text.split("\n"), glyphs = [];
      for (let c = 0; c * column * advance < width; c++) for (let r = 0; r < rows; r++) {
        const line = lines[(c * rows + r) % lines.length].slice(0, column - 3), kind = Array(line.length).fill(0);
        for (const m of line.matchAll(kinds)) kind.fill(m[1] ? 2 : 1, m.index, m.index + m[0].length);
        for (let i = 0, x = (c * column + 1) * advance; i < line.length; x += line[i] === " " ? advance : ctx.measureText(line[i]).width, i++) if (line[i] !== " ") glyphs.push({ c: line[i], kind: kind[i], x, y: (r + 0.8) * row, turn: (r + i / column) / rows, late: Math.random() });
      }
      return glyphs;
    });
    // Sample each phrase as a grid of points, with the same number of characters at most.
    shapes = phrases.map((words, n) => {
      const lines = narrow ? words : [words.join(" ")];
      const off = new OffscreenCanvas(width, height), o = off.getContext("2d", { willReadFrequently: true });
      const edge = Math.max(20, width * 0.05, (width - 1240) / 2);
      const font = (px) => `700 ${px}px "Host Grotesk", system-ui, sans-serif`;
      o.font = font(100);
      o.letterSpacing = "-2px";
      const widest = Math.max(...lines.map((l) => o.measureText(l).width));
      const px = Math.min((height - 50) / (narrow ? 2.25 : 1.15), ((width - edge * 2) * 0.985 / widest) * 100);
      o.font = font(px);
      o.letterSpacing = `${-px / 50}px`;
      const bars = lines.map((l, i) => ({ x: edge - px * 0.1, y: height / 2 - (lines.length * px * 1.1) / 2 + i * px * 1.1, w: o.measureText(l).width + px * 0.2, h: px * 1.06 }));
      lines.forEach((l, i) => o.fillText(l, edge, bars[i].y + px * 0.79));
      const { data } = o.getImageData(0, 0, width, height);
      let points, step = small * 0.66;
      do {
        points = [];
        for (let y = 0; y < height; y += step * 1.35) for (let x = 0; x < width; x += step) if (data[((y | 0) * width + (x | 0)) * 4 + 3] > 120) points.push([x - small * 0.31, y + small * 0.35]);
        step *= 1.06;
      } while (points.length > 2600);
      // Nearby characters go to nearby places, so the movement reads as a drift.
      const from = points.map(() => scenes[n][Math.floor(Math.random() * scenes[n].length)]).sort((a, b) => a.x - b.x);
      points.sort((a, b) => a[0] - b[0]);
      const flying = from.map((g, i) => ({ ...g, to: points[i], late: Math.random() }));
      return { bars, flying, lines, font: o.font, spacing: o.letterSpacing, edge, px };
    });
  };

  const pointer = { x: -999, y: 0, power: 0, goal: 0 };
  const draw = (n, gather, marker, written) => {
    const { bars, flying, lines, font, spacing, edge, px } = shapes[n], solid = ease(marker);
    ctx.clearRect(0, 0, width, height);
    const place = (g) => {
      let x = g.x, y = g.y;
      if (g.to) {
        const t = ease(gather * 1.7 - g.late * 0.7), bend = Math.sin(t * Math.PI) * 46 * (g.late - 0.5);
        x += (g.to[0] - x) * t + bend;
        y += (g.to[1] - y) * t - bend;
      }
      if (pointer.power > 0.01) {
        const dx = x - pointer.x, dy = y - pointer.y, d = Math.hypot(dx, dy) || 1;
        if (d < 110) { const push = (1 - d / 110) ** 2 * 46 * pointer.power; x += (dx / d) * push; y += (dy / d) * push; }
      }
      ctx.fillText(g.c, x, y);
    };
    ctx.font = `500 ${size}px Recursive, monospace`;
    // The code stays where it is. A new phrase writes its own code over the last one's.
    const old = written < 1 && clock > total ? scenes[(n + scenes.length - 1) % scenes.length] : [];
    [ink, "#2b9a72", "#b58500"].forEach((color, kind) => {
      ctx.fillStyle = color;
      ctx.globalAlpha = (kind ? 0.85 : 0.5) * (1 - 0.68 * ease(gather));
      for (const g of scenes[n]) if (g.kind === kind && g.turn <= written) place(g);
      for (const g of old) if (g.kind === kind && g.turn > written + 0.06) place(g);
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = pen;
    bars.forEach((b, i) => {
      const t = ease(marker * 1.5 - i * 0.5);
      if (t > 0) { ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w * t, b.h, Math.min(14, (b.w * t) / 2)); ctx.fill(); }
    });
    ctx.fillStyle = ink;
    ctx.globalAlpha = Math.min(1, gather * 4) * (1 - solid);
    ctx.font = `800 ${size + (small - size) * ease(gather)}px Recursive, monospace`;
    if (gather && solid < 1) flying.forEach(place);
    // Once marked, the characters settle into plain, solid letters.
    ctx.globalAlpha = solid;
    ctx.fillStyle = deep;
    ctx.font = font;
    ctx.letterSpacing = spacing;
    if (solid) lines.forEach((l, i) => ctx.fillText(l, edge, bars[i].y + px * 0.79));
    ctx.letterSpacing = "0px";
    ctx.globalAlpha = 1;
  };

  // One phrase: write code, gather, mark, hold, let go.
  const parts = [1300, 1500, 600, 2600, 350, 1100], total = parts.reduce((a, b) => a + b);
  const at = (t) => {
    const n = Math.floor(t / total) % phrases.length;
    let r = t % total;
    const part = parts.findIndex((d) => r < d || ((r -= d), false)), p = r / parts[part];
    return [n, [0, p, 1, 1, 1, 1 - p][part], [0, 0, p, 1, 1 - p, 0][part], part ? 1 : p];
  };
  let clock = 0, last = 0, paused = still, visible = false, frame = 0, shown = "";
  const tick = (now) => {
    frame = 0;
    if (!visible || !shapes.length) return;
    if (!paused) clock += Math.max(0, Math.min(50, now - last));
    last = now;
    pointer.power += (pointer.goal - pointer.power) * 0.12;
    const moving = Math.abs(pointer.goal - pointer.power) > 0.01 || pointer.power > 0.01;
    const state = paused ? [at(clock)[0], 1, 1, 1] : at(clock);
    const key = state.join();
    if (key !== shown || moving) draw(...state);
    shown = key;
    if (!paused || moving) wake();
  };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
  const refresh = () => { layout(); shown = ""; last = performance.now(); wake(); };
  canvas.addEventListener("pointermove", (e) => {
    if (still) return;
    Object.assign(pointer, { x: e.offsetX, y: e.offsetY, goal: 1 });
    wake();
  });
  canvas.addEventListener("pointerleave", () => { pointer.goal = 0; wake(); });
  const pause = $("#pause");
  pause.hidden = still;
  pause.addEventListener("click", () => {
    paused = !paused;
    // Continue from the finished words that were on screen.
    if (!paused) clock = Math.floor(clock / total) * total + parts[0] + parts[1] + parts[2];
    pause.textContent = paused ? "Play" : "Pause";
    last = performance.now();
    wake();
  });
  let seen = 0;
  new ResizeObserver(() => { if (canvas.clientWidth !== seen) { seen = canvas.clientWidth; refresh(); } }).observe(canvas);
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; last = performance.now(); if (visible) wake(); }).observe(canvas);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", refresh);
  new MutationObserver(refresh).observe(document.documentElement, { attributeFilter: ["data-theme"] });
  Promise.all([document.fonts.load('700 100px "Host Grotesk"'), document.fonts.load("500 11px Recursive")]).then(refresh, () => {});

  // The task manager: a spec, shown as the document it is, and the file compiled from it.
  const doc = $("#app-spec"), pick = $("#app-file");
  // Text with its @ mentions highlighted and its `code` in code font.
  const inline = (el, text) => {
    for (const [i, part] of text.split(/(@[a-z]+\/[a-z-]+|`[^`]+`)/).entries()) {
      if (!(i % 2)) { el.append(part); continue; }
      const m = document.createElement(part.startsWith("@") ? "mark" : "code");
      m.textContent = part.startsWith("@") ? part : part.slice(1, -1);
      el.append(m);
    }
  };
  const render = (spec) => {
    doc.replaceChildren();
    let list = null, para = null;
    for (const line of spec.split("\n")) {
      if (!line.trim()) { list = para = null; continue; }
      const t = line.trim();
      if (t.startsWith("## ")) { list = para = null; const h = document.createElement("h4"); inline(h, t.slice(3)); doc.append(h); continue; }
      if (t.startsWith("- ")) {
        para = null;
        if (!list) { list = document.createElement("ul"); doc.append(list); }
        const li = document.createElement("li"); inline(li, t.slice(2)); list.append(li);
        if (line.startsWith("  ")) li.className = "sub";
        continue;
      }
      if (list && line.startsWith("  ")) { list.lastElementChild.append(" "); inline(list.lastElementChild, t); continue; }
      list = null;
      if (para) { para.append(" "); inline(para, t); continue; }
      para = document.createElement("p"); inline(para, t); doc.append(para);
    }
  };
  pick.append(...APP.map((f, i) => new Option(`spec/${f.spec}`, i)));
  const showFile = () => {
    const f = APP[pick.value];
    render(f.specText);
    $("#app-out").textContent = `generated/${f.code}`;
    $("#app-code").textContent = f.codeText;
  };
  pick.addEventListener("change", showFile);
  showFile();

  // The retry policy, running the code LLMC compiled.
  const times = $("#times"), wait = $("#wait"), waits = $("#waits");
  let before = [];
  const policy = () => RETRY[`${times.value}-${wait.value}`];
  const delays = () => { const all = []; for (let d; (d = policy().run(all.length + 1)) !== null; ) all.push(d); return all; };
  const show = () => {
    const all = delays(), longest = Math.max(4000, ...all);
    waits.replaceChildren(...all.map((d, i) => {
      const row = document.createElement("li"), bar = document.createElement("i"), label = document.createElement("span");
      bar.style.width = `${(d / longest) * 100}%`;
      label.textContent = `${d / 1000} s`;
      const track = document.createElement("div");
      track.append(bar, label);
      row.append(`Retry ${i + 1}`, track);
      return row;
    }));
  };
  const change = () => {
    const lines = policy().code.split("\n");
    $("#retry-code").replaceChildren(...lines.map((l, i) => {
      const row = document.createElement("span");
      row.textContent = l;
      if (before.length && l !== before[i]) row.animate([{ background: pen, color: deep }, { background: pen, color: deep, offset: 0.6 }, {}], { duration: 2200 });
      return row;
    }));
    before = lines;
    show();
  };
  times.addEventListener("change", change);
  wait.addEventListener("change", change);
  change();

  $("#same").append(...Array.from({ length: 5 }, (_, i) => {
    const row = document.createElement("p"), code = document.createElement("code");
    code.textContent = "2f1aa6ff0588";
    row.append(`Build ${i + 1}`, code);
    return row;
  }));
}
