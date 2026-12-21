// Compiler-owned terminal that runs the program in the browser.
import { main } from "{{specifier}}";

const COMMAND = "{{command}}";
const screen = document.querySelector<HTMLElement>("#screen")!;
const form = document.querySelector<HTMLFormElement>("#prompt")!;
const input = document.querySelector<HTMLInputElement>("#line")!;
const history: string[] = [];
let back = 0;

/** Split a command line into words, keeping quoted text together. */
function words(line: string): string[] {
  return [...line.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
}

function show(line: string): void {
  const typed = document.createElement("div");
  typed.className = "typed";
  typed.textContent = `$ ${line}`;
  const out = document.createElement("pre");
  try {
    const args = words(line);
    if (args[0] === COMMAND) args.shift();
    out.textContent = main(args);
  } catch (e) {
    out.className = "error";
    out.textContent = `The program stopped with an error: ${e instanceof Error ? e.message : String(e)}`;
  }
  screen.append(typed, out);
  // Scroll this page only: scrollIntoView would also scroll a page the terminal is shown in.
  window.scrollTo(0, document.documentElement.scrollHeight);
}

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const line = input.value.trim();
  input.value = "";
  if (line === "") return;
  if (line === "clear") {
    screen.replaceChildren();
    return;
  }
  history.push(line);
  back = 0;
  show(line.startsWith(`${COMMAND} `) || line === COMMAND ? line : `${COMMAND} ${line}`);
});

input.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
  e.preventDefault();
  back = Math.max(0, Math.min(history.length, back + (e.key === "ArrowUp" ? 1 : -1)));
  input.value = back === 0 ? "" : history[history.length - back];
});

document.addEventListener("click", () => {
  if (!window.getSelection()?.toString()) input.focus();
});

show(COMMAND);
// Inside another page, such as the playground, wait for a click so the page does not scroll here.
if (window === window.top) input.focus();
