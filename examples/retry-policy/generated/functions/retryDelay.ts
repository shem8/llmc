export function retryDelay(retryNumber: number): number | null {
  if (retryNumber < 1 || retryNumber > 3) {
    return null;
  }
  return Math.pow(2, retryNumber - 1) * 1000;
}
