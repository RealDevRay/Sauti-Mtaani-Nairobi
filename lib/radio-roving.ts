import type { KeyboardEvent } from "react";

/** Arrow/Home/End navigation for custom `role="radio"` button groups. */
export function handleRadioGroupKeyDown(
  e: KeyboardEvent,
  values: readonly number[],
  current: number | undefined,
  onSelect: (value: number) => void
): void {
  if (values.length === 0) return;
  const keys = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"];
  if (!keys.includes(e.key)) return;
  e.preventDefault();
  const idx = current !== undefined ? values.indexOf(current) : -1;
  let next = idx;
  if (e.key === "Home") next = 0;
  else if (e.key === "End") next = values.length - 1;
  else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
    next = idx < 0 ? 0 : Math.min(idx + 1, values.length - 1);
  } else {
    next = idx < 0 ? values.length - 1 : Math.max(idx - 1, 0);
  }
  onSelect(values[next]!);
}
