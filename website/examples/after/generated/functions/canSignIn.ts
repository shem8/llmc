export function canSignIn(wrongPasswords: number, minutesSinceLast: number): boolean {
  if (wrongPasswords >= 5) {
    return minutesSinceLast >= 15;
  }
  return true;
}
