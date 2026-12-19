import { retryDelay } from "./functions/retryDelay";
import "./styles/global.css";

export function App() {
  const retryItems = [];
  let retryNumber = 1;
  let delay = retryDelay(retryNumber);

  while (delay !== null) {
    retryItems.push(`Wait ${delay} ms`);
    retryNumber++;
    delay = retryDelay(retryNumber);
  }

  return (
    <main>
      <h1>Retry policy</h1>
      <ol>
        {retryItems.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ol>
      <p>Then give up.</p>
    </main>
  );
}
