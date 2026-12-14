{
  const $ = (q) => document.querySelector(q);
  const el = (tag, text = "", className = "") => Object.assign(document.createElement(tag), { textContent: text, className });

  const sentence = (text, marked) => {
    const [, start, rest] = text.match(/^(# |## |- )?(.*)$/);
    const node = el({ "# ": "h4", "## ": "h5" }[start] ?? "p", "", start === "- " ? "li" : "");
    node.append(marked ? el("mark", rest) : rest);
    return node;
  };
  const reveal = (box, target) => {
    if (target) box.scrollTop = target.offsetTop - box.clientHeight / 2 + target.offsetHeight / 2;
  };

  let edit = LLMC.edits[0], side = "after";
  const picks = LLMC.edits.map((e) => {
    const b = Object.assign(el("button", e.name), { type: "button" });
    b.addEventListener("click", () => { edit = e; side = "after"; show(); });
    return b;
  });
  $("#edits").append(...picks);
  const sides = [...document.querySelectorAll("#sides button")];
  for (const b of sides) b.addEventListener("click", () => { side = b.dataset.side; show(); });

  const show = () => {
    picks.forEach((b, i) => b.setAttribute("aria-pressed", String(LLMC.edits[i] === edit)));
    sides.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.side === side)));
    const { spec, code } = edit[side];
    $("#spec-file").textContent = edit.spec;
    $("#code-file").textContent = edit.output;
    $("#spec").replaceChildren(...spec.lines.map((l, i) => sentence(l, spec.marks.includes(i))));
    $("#code").replaceChildren(...code.lines.map((l, i) => el("span", l, code.marks.includes(i) ? "on" : "")));
    reveal($("#spec"), $("#spec mark")?.parentElement);
    reveal($("#code"), $("#code .on"));
    // Replacing the frame keeps its pages out of the browser history.
    const old = $("#frame");
    const frame = Object.assign(el("iframe"), { id: "frame", title: "The compiled app", src: `app/${edit.key}-${side}.html` });
    old.replaceWith(frame);
    $("#result").replaceChildren(...(side === "after"
      ? [el("b", `${edit.sent} of ${edit.total} parts rebuilt, in ${edit.seconds} seconds.`), " The other parts weren’t touched. This is a recorded build of the example app."]
      : ["This is the app before the change. Switch to After to see what the new sentence did."]));
  };
  show();

  $("#twice-spec").append(...LLMC.twice.spec.map((l) => sentence(l)));
  $("#code-a").textContent = LLMC.twice.code[0];
  $("#code-b").textContent = LLMC.twice.code[1];
  $("#grid").append(...Array.from({ length: LLMC.edits[0].total }, (_, i) => el("i", "", i === 35 ? "hit" : "")));
  const times = LLMC.edits.map((e) => e.seconds);
  $("#range").textContent = `${Math.min(...times)} and ${Math.max(...times)} seconds`;
}
