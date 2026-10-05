/** Numbers inherit the surrounding font and weight, including 1 / ১. */
export function NumberText({ value }: { value: string | number }) { return <>{String(value)}</>; }
