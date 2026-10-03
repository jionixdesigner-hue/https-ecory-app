/** Keep digit one lighter without changing the weight of the surrounding label. */
export function NumberText({ value }: { value: string | number }) {
  return <>{String(value).split(/([1১])/).map((part, index) => part === "1" || part === "১" ? <span key={index} className="ecory-one">{part}</span> : part)}</>;
}
