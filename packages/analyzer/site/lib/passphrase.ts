const KEY = "cpc.passphrase";

export function getPassphrase(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function setPassphrase(value: string): void {
  try {
    localStorage.setItem(KEY, value);
  } catch {}
}

export function clearPassphrase(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
