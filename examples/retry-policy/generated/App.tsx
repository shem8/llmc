import { retryDelay } from "./functions/retryDelay";
import "./styles/global.css";

export function App() {
  const retryItems: React.ReactNode[] = [];

  for (let retryNumber = 1; ; retryNumber++) {
    const delay = retryDelay(retryNumber);
    if (delay === null) {
      break;
    }
    retryItems.push(<li key={retryNumber}>Wait {delay} ms</li>);
  }

  return (
    <main>
      <h1>Retry policy</h1>
      <ol>{retryItems}</ol>
      <p>Then give up.</p>
    </main>
  );
}
