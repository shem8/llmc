import type * as React from "react";
import { retryDelay } from "./functions/retryDelay";
import "./styles/global.css";

export function App(): React.ReactNode {
  const retryDelays: number[] = [];
  let retry = 1;
  let delay = retryDelay(retry);

  while (delay !== null) {
    retryDelays.push(delay);
    retry++;
    delay = retryDelay(retry);
  }

  return (
    <main>
      <h1>Retry policy</h1>
      <ol>
        {retryDelays.map((delay, index) => (
          <li key={index}>Wait {delay} ms</li>
        ))}
      </ol>
      <p>Then give up.</p>
    </main>
  );
}
