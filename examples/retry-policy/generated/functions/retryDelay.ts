export function retryDelay(retryCount: number): number | null {
  if (retryCount < 1 || retryCount > 3) {
    return null;
  }
  return Math.pow(2, retryCount - 1) * 1000;
}
