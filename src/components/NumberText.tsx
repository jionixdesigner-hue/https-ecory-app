import { Fragment } from "react";

/** Preserve regular copy; emphasize only explicit lines containing 1 / ১. */
export function NumberText({ value }: { value: string | number }) {
  const text = String(value);
  if (!text.includes("\n")) return <>{text}</>;
  return <span data-number-lines="true">{text.split("\n").map((line, i) => (
    <Fragment key={i}>{i > 0 && "\n"}<span className={/[1১]/.test(line) ? "ecory-one-line" : undefined}>{line}</span></Fragment>
  ))}</span>;
}
