// Analytics facade. No-op for now: plug a real provider in here later and
// every call site keeps working.

export type EventProps = Record<string, string | number | boolean>;

export function trackEvent(name: string, props?: EventProps): void {
  void name;
  void props;
}
