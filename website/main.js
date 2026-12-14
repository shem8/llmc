{
  const $ = (q, root = document) => root.querySelector(q);
  const all = (q, root = document) => [...root.querySelectorAll(q)];
  const el = (tag, text = "", className = "") => Object.assign(document.createElement(tag), { textContent: text, className });
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const { store, code, words } = LLMC;

  // Two towers of the same ten parts. [layer, first column, width], of 14 columns.
  const places = [[0, 0, 4], [0, 4, 4], [0, 8, 6], [1, 0, 4], [1, 4, 4], [1, 8, 3], [1, 11, 3], [2, 1, 6], [3, 2, 5], [4, 2, 5]];
  const build = (box, shapes) => places.map(([layer, col, width], i) => {
    const b = el("div", "", "block");
    b.dataset.l = layer;
    b.style.cssText = `left:${col / 0.14}%;width:${width / 0.14}%;bottom:calc(12px + ${layer} * 100% / 5.3);z-index:${layer * 20 + col + 1}`;
    b.append(el("span", store.titles[i]), el("div", "", "lines"));
    box.append(b);
    paint(b, shapes[i]);
    return b;
  });
  const paint = (b, shape) => $(".lines", b).replaceChildren(...shape.slice(0, 7).map(([indent, length]) => {
    const i = el("i");
    i.style.marginLeft = `${indent * 3}%`;
    i.style.width = `${Math.min(100 - indent * 3, 10 + length * 1.3)}%`;
    return i;
  }));
  const left = build($("#again"), store.again), right = build($("#llmc"), store.llmc);
  const at = (id) => store.parts.indexOf(id);
  const names = (ids) => ids.map((id) => store.titles[at(id)]).join(", ").replace(/, ([^,]*)$/, " and $1");
  const mark = (b, text) => { $(".tag", b)?.remove(); if (text) b.append(el("span", text, "tag")); };

  const say = (e, done) => {
    const title = store.titles[at(e.part)], box = $("#say");
    box.replaceChildren(el("b", `${title}:`));
    if (!e.before) return done ? box.append("add ", el("ins", "a country")) : box.append("name and years");
    const [a, b] = [e.before, e.after].map((s) => s.split(" "));
    a.forEach((w, i) => {
      if (!done || w === b[i]) return box.append(`${w} `);
      const [old, now] = [w, b[i]].map((s) => s.replace(/[,.]$/, ""));
      box.append(el("del", old), " ", el("ins", now), `${w.slice(old.length)} `);
    });
  };
  const verdict = (e) => {
    const n = store.parts.length, extra = e.again.filter((id) => id !== e.part);
    $("#again-says").replaceChildren(el("b", `${e.again.length} of ${n} parts changed`), extra.length < 5 ? `${names(extra)} ${extra.length > 1 ? "were" : "was"} not part of the request.` : `${extra.length} of them were not part of the request.`);
    $("#llmc-says").replaceChildren(el("b", `${e.llmc.length} of ${n} parts changed`), e.rebuilt.length ? `${e.rebuilt.length} parts that use it were built again and came out identical.` : `The other ${n - 1} weren’t touched.`);
  };
  const before = () => {
    left.forEach((b, i) => { b.classList.remove("hot"); mark(b); paint(b, store.again[i]); });
    right.forEach((b, i) => { b.classList.remove("hot"); mark(b); paint(b, store.llmc[i]); });
  };
  const redo = (e, i) => {
    const hit = e.again.includes(store.parts[i]);
    paint(left[i], e.againShape[i]);
    left[i].classList.toggle("hot", hit);
  };
  const swap = (e) => { const i = at(e.part); paint(right[i], e.llmcShape[i]); right[i].classList.add("hot"); };
  const after = (e) => { before(); say(e, true); verdict(e); left.forEach((_, i) => redo(e, i)); swap(e); e.rebuilt.forEach((id) => mark(right[at(id)], "same")); };

  const stage = $("#stage"), play = $("#play");
  let current = 0, run = 0, active = false, playing = false, moves = new Set();
  const label = { policy: "Refund limit", loyal: "Loyalty", customer: "Customer" };
  const picks = store.edits.map((e, i) => {
    const b = Object.assign(el("button", label[e.key]), { type: "button" });
    b.addEventListener("click", () => start(i));
    $("#edits").append(b);
    return b;
  });
  // Also ends animations that have finished but still hold their last frame.
  const settle = (b) => b.getAnimations().forEach((m) => m.cancel());
  const stop = () => {
    run++;
    active = playing = false;
    [...left, ...right].forEach(settle);
    right.forEach((b, i) => (b.style.zIndex = places[i][0] * 20 + places[i][1] + 1));
    moves.clear();
    stage.classList.remove("waiting");
    play.textContent = "Play";
  };
  const choose = (i) => { current = i; picks.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i))); };

  const start = async (i) => {
    stop();
    choose(i);
    const e = store.edits[i];
    if (still) return after(e);
    const id = ++run;
    active = playing = true;
    play.textContent = "Pause";
    const move = (node, frames, options) => {
      const m = node.animate(frames, { fill: "backwards", ...options });
      moves.add(m);
      m.finished.then(() => moves.delete(m), () => {});
      if (!playing) m.pause();
      return m;
    };
    // Time spent off screen does not count.
    const wait = async (ms) => {
      for (let t = 0; t < ms; ) {
        await new Promise((r) => setTimeout(r, 30));
        if (id !== run) throw 0;
        if (playing) t += 30;
      }
    };
    const again = async () => {
      // Everything goes up in the air...
      left.forEach((b, n) => {
        const x = (places[n][1] + places[n][2] / 2 - 7) * 13, turn = (n % 2 ? 1 : -1) * (12 + (n * 7) % 20);
        b.up = move(b, [{ transform: "none", opacity: 1 }, { transform: `translate(${x}px,${-40 - (n * 37) % 70}px) rotate(${turn}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${x * 1.4}px,-130px) rotate(${turn * 2}deg)`, opacity: 0 }],
          { duration: 900, delay: (9 - n) * 35, easing: "cubic-bezier(.4,0,.7,1)", fill: "both" });
      });
      await wait(1350);
      // ...and is stacked again from the bottom, not quite as it was.
      for (const [n, b] of left.entries()) {
        redo(e, n);
        b.up.cancel();
        move(b, [{ transform: `translateY(-260px) rotate(${n % 2 ? 7 : -7}deg)`, opacity: 0, easing: "cubic-bezier(.5,0,.9,.6)" }, { opacity: 1, offset: 0.3 }, { transform: "none", offset: 0.62, easing: "ease-out" }, { transform: "translateY(-9px)", offset: 0.8, easing: "ease-in" }, { transform: "none" }],
          { duration: 620 });
        left.slice(n + 1).forEach((x) => (x.style.opacity = 0));
        b.style.opacity = "";
        await wait(190);
      }
    };
    const compile = async () => {
      const n = at(e.part), b = right[n], out = places[n][1] < 6 ? -1 : 1;
      const away = `translate(${out * 34}px,0) scale(1.06)`;
      b.style.zIndex = 200;
      move(b, [{ transform: "none" }, { transform: away }], { duration: 420, easing: "cubic-bezier(.3,0,.2,1)", fill: "both" });
      await wait(460);
      move(b, [{ transform: away }, { transform: `${away} rotateX(90deg)` }], { duration: 240, easing: "ease-in", fill: "both" });
      await wait(260);
      swap(e);
      move(b, [{ transform: `${away} rotateX(-90deg)` }, { transform: away }], { duration: 300, easing: "ease-out", fill: "both" });
      await wait(650);
      settle(b);
      move(b, [{ transform: away }, { transform: "none" }], { duration: 380, easing: "cubic-bezier(.3,0,.2,1.35)" });
      await wait(420);
      b.style.zIndex = places[n][0] * 20 + places[n][1] + 1;
      for (const id of e.rebuilt) {
        const up = right[at(id)];
        move(up, [{ transform: "none" }, { transform: "translateY(-12px)" }, { transform: "none" }], { duration: 420, easing: "ease-in-out" });
        await wait(230);
        mark(up, "same");
        await wait(160);
      }
    };
    try {
      before();
      verdict(e);
      stage.classList.add("waiting");
      say(e, false);
      await wait(1100);
      say(e, true);
      move($("#say ins"), [{ transform: "scale(.4)", opacity: 0 }, { transform: "scale(1.12)", opacity: 1, offset: 0.7 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
      await wait(700);
      const sides = [again(), compile()];
      sides.forEach((s) => s.catch(() => {}));
      await Promise.all(sides);
      await wait(350);
      stage.classList.remove("waiting");
      await wait(6000);
      start((i + 1) % store.edits.length);
    } catch (reason) {
      if (reason !== 0) throw reason;
    } finally {
      if (id !== run) left.forEach((b) => (b.style.opacity = ""));
    }
  };
  play.addEventListener("click", () => {
    if (!active) return start(current);
    stop();
    left.forEach((b) => (b.style.opacity = ""));
    after(store.edits[current]);
  });
  choose(0);
  after(store.edits[0]);
  if (still) play.hidden = true;
  else new IntersectionObserver(([x]) => {
    if (!run && x.isIntersecting) return start(0);
    playing = active && x.isIntersecting;
    moves.forEach((m) => (playing ? m.play() : m.pause()));
  }, { threshold: 0.2 }).observe(stage);

  $("#ship-a").textContent = store.shipping[0];
  $("#ship-b").textContent = store.shipping[1];

  // Repeated builds, one bar for every line.
  const bars = (box, runs) => runs.forEach((lines, n) => {
    const row = el("div", "", "build"), strip = el("div", "", "bars");
    strip.append(...lines.map(([length, differs]) => { const i = el("i", "", differs ? "d" : ""); i.style.height = `${Math.min(100, 6 + length * 1.35)}%`; return i; }));
    row.append(el("span", `Build ${n + 1}`), strip);
    box.append(row);
  });
  const one = store.llmc.flat().map(([, length]) => [length, 0]);
  bars($("#stable"), Array(5).fill(one));
  bars($("#loose"), store.runs);

  // One change, reviewed twice.
  $("#code-count").textContent = `${code.files.length} files, ${code.added + code.removed} changed lines`;
  $("#word-count").textContent = `${words.files.length} short edits`;
  const codeBox = el("div");
  for (const f of code.files) {
    codeBox.append(el("h4", f.file), ...f.lines.filter((l, i) => l !== "@@" || i).map((l) => {
      if (l === "@@") return el("span", "…");
      const key = l.startsWith("+") && l.includes("customerYears >= 2");
      return el("span", l, key ? "key" : { "+": "a", "-": "r" }[l[0]] ?? "");
    }));
  }
  $("#code-diff").append(codeBox);
  const called = { "functions/decide-refund.md": "Refunds", "functions/refund-message.md": "Refund message", "models/refund.md": "Possible decisions", "tests/decide-refund.md": "Refund tests" };
  for (const f of words.files) {
    // Join wrapped lines back into sentences.
    const sentences = [];
    for (const l of f.lines) {
      if (l === "@@" || !l.slice(1).trim()) continue;
      const text = l.slice(1);
      if (text.startsWith("  ") && sentences.length) sentences.at(-1)[1] += ` ${text.trim()}`;
      else sentences.push([l[0], text.replace(/^- /, "")]);
    }
    $("#word-diff").append(el("h4", called[f.file]), ...sentences.map(([sign, text]) =>
      el("p", text, `${{ "+": "a", "-": "r" }[sign] ?? ""}${sign === "+" && text.includes("offer store credit") ? " key" : ""}`)));
  }

  // The meaning fades once, when each line comes into view.
  if (!still) {
    const fading = new IntersectionObserver((entries) => {
      for (const x of entries) if (x.isIntersecting) {
        fading.unobserve(x.target);
        all(".gone", x.target).forEach((s, i) => s.animate([{ opacity: 1 }, { opacity: 0.16 }], { duration: 1400, delay: 500 + i * 250, easing: "ease-in-out", fill: "backwards" }));
      }
    }, { threshold: 0.8 });
    all("#fade li").forEach((li) => fading.observe(li));
  }
}
