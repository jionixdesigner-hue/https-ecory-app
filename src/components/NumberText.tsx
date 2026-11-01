/** Font substitution for Bengali ১ is handled by unicode-range in CSS. */
export function NumberText({ value }: { value: string | number }) {
  return <>{String(value)}</>;
}
