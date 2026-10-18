import { useEffect, useRef } from "react";

/** Keep number-line styling without rescanning the entire page on every update. */
export function useReadableText() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const marked = new Set<Element>(),
      pending = new Set<Element>();
    let frame = 0;
    const collect = (node: Node) => {
      const parent = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
      if (
        !parent ||
        parent.closest("script,style,textarea,[contenteditable=true],[data-number-lines]")
      )
        return;
      const semantic = parent.closest("p,button,a,label,h1,h2,h3,h4,h5,h6,del,li");
      if (!semantic && node.nodeType !== Node.TEXT_NODE) return;
      const block = semantic || parent;
      if (block === root) return;
      if (root.contains(block)) pending.add(block);
    };
    const subtree = (node: Node) => {
      collect(node);
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      let text: Node | null;
      while ((text = walker.nextNode())) collect(text);
    };
    const update = () => {
      frame = 0;
      marked.forEach((el) => {
        if (!root.contains(el)) {
          el.classList.remove("ecory-one-line");
          marked.delete(el);
        }
      });
      pending.forEach((el) => {
        const hasOne = root.contains(el) && /[1১]/.test(el.textContent || "");
        el.classList.toggle("ecory-one-line", hasOne);
        if (hasOne) marked.add(el);
        else marked.delete(el);
      });
      pending.clear();
    };
    subtree(root);
    update();
    const observer = new MutationObserver((records) => {
      records.forEach((record) => {
        collect(record.target);
        record.addedNodes.forEach(subtree);
      });
      if (!frame) frame = requestAnimationFrame(update);
    });
    observer.observe(root, { childList: true, characterData: true, subtree: true });
    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
      marked.forEach((el) => el.classList.remove("ecory-one-line"));
    };
  }, []);
  return ref;
}
