{
  const $ = (q, root = document) => root.querySelector(q);
  const all = (q, root = document) => [...root.querySelectorAll(q)];
  const el = (tag, text = "", className = "") => Object.assign(document.createElement(tag), { textContent: text, className });
  const still = matchMedia("(prefers-reduced-motion: reduce)");

  // One change, reviewed twice.
  const { code, words } = LLMC;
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
  const names = { "functions/decide-refund.md": "Refunds", "functions/refund-message.md": "Refund message", "models/refund.md": "Possible decisions", "tests/decide-refund.md": "Refund tests" };
  for (const f of words.files) {
    // Join wrapped lines back into sentences.
    const sentences = [];
    for (const l of f.lines) {
      if (l === "@@" || !l.slice(1).trim()) continue;
      const text = l.slice(1);
      if (text.startsWith("  ") && sentences.length) sentences.at(-1)[1] += ` ${text.trim()}`;
      else sentences.push([l[0], text.replace(/^- /, "")]);
    }
    $("#word-diff").append(el("h4", names[f.file]), ...sentences.map(([sign, text]) =>
      el("p", text, `${{ "+": "a", "-": "r" }[sign] ?? ""}${sign === "+" && text.includes("offer store credit") ? " key" : ""}`)));
  }

  // English, through the compiler, to code.
  const stage = $("#stage"), list = $("#english ol"), out = $("#out"), core = $("#core"), play = $("#play");
  let current = 0, run = 0, active = false, playing = false;

  const picks = LLMC.rules.map((r, i) => {
    const b = Object.assign(el("button", r.title), { type: "button" });
    b.addEventListener("click", () => { still.matches ? show(i) : start(i); });
    $("#rules").append(b);
    return b;
  });
  const show = (i) => {
    current = i;
    const r = LLMC.rules[i];
    stage.classList.remove("focus", "playing");
    all(".fly", stage).forEach((n) => n.remove());
    all("p", core).forEach((n) => n.classList.remove("now"));
    picks.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
    $("#english h2").textContent = r.title;
    $("#english .what").textContent = r.intro;
    list.replaceChildren(...r.sentences.map((s, n) => { const li = el("li", s); li.dataset.n = n; return li; }));
    out.replaceChildren(...r.code.map(([text, n]) => { const s = el("span", text); s.dataset.n = n; return s; }));
  };
  const at = (name) => all("p", core).forEach((n) => n.classList.toggle("now", n.dataset.at === name));

  const start = async (i) => {
    const id = ++run;
    show(i);
    active = playing = true;
    play.textContent = "Pause";
    stage.classList.add("playing");
    const lines = all("span", out), items = [...list.children], llm = $(".llm", core);
    lines.forEach((l) => (l.style.opacity = 0));
    // Paused time does not count, so the animation resumes where it stopped.
    const wait = async (ms) => {
      for (let t = 0; t < ms; ) {
        await new Promise((r) => setTimeout(r, 40));
        if (id !== run) throw 0;
        if (playing) t += 40;
      }
    };
    const type = (l) => {
      l.style.opacity = "";
      l.animate([{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }], { duration: 260, easing: `steps(${Math.max(4, l.textContent.length)})` });
    };
    try {
      await wait(700);
      lines.filter((l) => l.dataset.n === "-1").forEach(type);
      for (const [n, li] of items.entries()) {
        at("read");
        li.classList.add("on");
        stage.classList.add("focus");
        await wait(450);
        const home = stage.getBoundingClientRect(), to = llm.getBoundingClientRect();
        const text = li.firstChild, range = document.createRange();
        let delay = 0;
        for (const m of text.data.matchAll(/\S+/g)) {
          range.setStart(text, m.index);
          range.setEnd(text, m.index + m[0].length);
          const from = range.getBoundingClientRect(), w = el("span", m[0], "fly");
          stage.append(w);
          const x = from.left - home.left, y = from.top - home.top;
          const tx = to.left + to.width / 2 - home.left - from.width / 2, ty = to.top + to.height / 2 - home.top - from.height / 2;
          w.animate([
            { transform: `translate(${x}px,${y}px)`, opacity: 1 },
            { opacity: 1, offset: 0.75 },
            { transform: `translate(${tx}px,${ty}px) scale(.3)`, opacity: 0 },
          ], { duration: 720, delay, easing: "cubic-bezier(.6,0,.4,1)", fill: "both" }).finished.then(() => w.remove(), () => {});
          delay += 45;
        }
        await wait(delay + 420);
        at("write");
        await wait(420);
        for (const l of lines.filter((l) => l.dataset.n === String(n))) {
          l.classList.add("on");
          type(l);
          await wait(130);
        }
        await wait(750);
        li.classList.replace("on", "read");
        lines.forEach((l) => l.classList.remove("on"));
        stage.classList.remove("focus");
      }
      at("check");
      await wait(1400);
      at();
      stage.classList.remove("playing");
      await wait(4500);
      start((i + 1) % LLMC.rules.length);
    } catch (stop) {
      if (stop !== 0) throw stop;
    }
  };
  play.addEventListener("click", () => {
    if (!active) return start(current);
    // Pausing shows the finished code, so that it can be explored.
    run++;
    active = playing = false;
    show(current);
    play.textContent = "Play";
  });

  // Pair a sentence with its code while the animation is not using the stage.
  stage.addEventListener("pointerover", (e) => {
    if (stage.classList.contains("playing")) return;
    const n = e.target.closest?.("[data-n]")?.dataset.n;
    const on = n !== undefined && n !== "-1";
    stage.classList.toggle("focus", on);
    all("[data-n]", stage).forEach((x) => x.classList.toggle("on", on && x.dataset.n === n));
  });
  stage.addEventListener("pointerleave", () => {
    if (stage.classList.contains("playing")) return;
    stage.classList.remove("focus");
    all(".on", stage).forEach((x) => x.classList.remove("on"));
  });

  show(0);
  if (still.matches) play.hidden = true;
  else {
    const seen = new IntersectionObserver(([e]) => {
      if (!run) return e.isIntersecting && start(0);
      playing = active && e.isIntersecting;
    }, { threshold: 0.25 });
    seen.observe(stage);
    // The meaning fades once, when the list comes into view.
    const fading = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) {
        fading.unobserve(e.target);
        all(".gone", e.target).forEach((s, i) => s.animate([{ opacity: 1 }, { opacity: 0.16 }], { duration: 1400, delay: 500 + i * 250, easing: "ease-in-out", fill: "backwards" }));
      }
    }, { threshold: 0.8 });
    all("#fade li").forEach((li) => fading.observe(li));
  }
}
