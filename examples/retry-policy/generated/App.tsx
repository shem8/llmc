import { retryDelay } from "./functions/retryDelay";
import "./styles/global.css";

export function App() {
  const retryDelays = [];
  let retryCount = 1;
  let delay = retryDelay(retryCount);

  while (delay !== null) {
    retryDelays.push(delay);
    retryCount++;
    delay = retryDelay(retryCount);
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
