{
  const $ = (q) => document.querySelector(q);
  const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text ?? "" }, props);
  const choose = (group, items, label, show) => {
    const buttons = items.map((item) => {
      const b = el("button", label(item), { type: "button" });
      b.addEventListener("click", () => select(item));
      return b;
    });
    const select = (item) => {
      buttons.forEach((b, i) => b.setAttribute("aria-pressed", String(items[i] === item)));
      show(item);
    };
    group.replaceChildren(...buttons);
    select(items[0]);
  };

  // Listing: sentences on the left, the lines they became on the right.
  const listing = $("#listing");
  const focusPair = (p) => {
    listing.classList.toggle("focus", p != null);
    listing.querySelectorAll("[data-p]").forEach((n) => n.classList.toggle("on", n.dataset.p === p));
  };
  const pairOf = (e) => e.target.closest?.("[data-p]")?.dataset.p;
  listing.addEventListener("pointerover", (e) => e.pointerType === "mouse" && focusPair(pairOf(e)));
  listing.addEventListener("pointerleave", () => focusPair());
  listing.addEventListener("focusin", (e) => focusPair(pairOf(e)));
  listing.addEventListener("focusout", () => focusPair());

  choose($(".pick"), LLMC.listings, (l) => l.name, (l) => {
    focusPair();
    $("#spec-file").textContent = l.spec;
    $("#code-file").textContent = l.output;
    $("#spec").replaceChildren(
      el("h4", l.title),
      ...l.sentences.map(([text, p]) => {
        const row = el("p");
        if (p) {
          const b = el("button", text, { type: "button", className: `m${p}` });
          b.dataset.p = p;
          row.append(b);
        } else row.textContent = text;
        return row;
      }),
    );
    const pairs = new Map(l.lines);
    $("#code").replaceChildren(
      ...l.code.split("\n").flatMap((line, i) => {
        const p = pairs.get(i + 1);
        const indent = line.match(/^ */)[0];
        if (!p) return [line, "\n"];
        const s = el("span", line.slice(indent.length), { className: `m${p}` });
        s.dataset.p = p;
        return [indent, s, "\n"];
      }),
    );
  });

  // Recorded incremental builds.
  const kinds = Object.entries(Object.groupBy(LLMC.modules, (m) => m.group));
  $("#modules").replaceChildren(
    ...kinds.map(([group, modules]) => {
      const box = el("div"), list = el("ul");
      list.append(...modules.map((m) => {
        const li = el("li");
        li.dataset.id = m.id;
        li.append(el("span", m.name));
        return li;
      }));
      box.append(el("h3", group), list);
      return box;
    }),
  );
  choose($(".edits"), LLMC.edits, (e) => e.name, (e) => {
    $(".diff del").textContent = e.from;
    $(".diff ins").textContent = e.to;
    const n = e.sent.length;
    $(".count").replaceChildren(el("b", `${n} of ${LLMC.modules.length}`), n === 0 ? "modules compiled. The earlier result was reused." : e.rejected ? "modules sent to the model" : "modules compiled");
    if (e.rejected) $(".count").append(`. ${e.rejected.length} came back wrong, so the previous build stayed. After rewording those ${e.rejected.length} specifications, ${e.retry} more modules were compiled and the change was published.`);
    document.querySelectorAll("#modules li").forEach((li) => {
      li.classList.toggle("sent", e.sent.includes(li.dataset.id));
      li.classList.toggle("rejected", !!e.rejected?.includes(li.dataset.id));
    });
  });
}
