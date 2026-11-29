/** Digits use the Tatsam unicode range in the app font stack. */
export function NumberText({ value }: { value: string | number }) {
  return <>{String(value)}</>;
}
