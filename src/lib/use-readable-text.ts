import { useEffect, useRef } from "react";

/** Emphasize the whole label/line, never just the digit 1. */
export function useReadableText() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let frame = 0;
    const marked = new Set<Element>();
    const update = () => {
      frame = 0;
      marked.forEach(el => el.classList.remove("ecory-one-line"));
      marked.clear();
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        if (!/[1১]/.test(node.textContent || "")) continue;
        const parent = node.parentElement;
        if (!parent || parent.closest("script, style, textarea, [contenteditable=true], [data-number-lines]")) continue;
        const block = parent.closest("p, button, a, label, h1, h2, h3, h4, h5, h6, del, li") || parent;
        if (!root.contains(block)) continue;
        block.classList.add("ecory-one-line");
        marked.add(block);
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    update();
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      marked.forEach(el => el.classList.remove("ecory-one-line"));
    };
  }, []);
  return ref;
}
