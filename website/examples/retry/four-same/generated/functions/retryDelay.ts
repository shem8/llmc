export function retryDelay(retry: number): number | null {
  if (retry < 1 || retry > 4) {
    return null;
  }
  return 1000;
}
