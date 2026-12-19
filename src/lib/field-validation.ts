/**
 * Field-level errors, the same everywhere in the app:
 * only the wrong box turns red, it gives a short shake (and a light buzz on phones),
 * a small floating note appears under it, and typing clears it. Text and cursor stay.
 */
let nextErrorId = 0;
const controls = "input,textarea,select";
const ICON =
  '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor"/><rect x="9" y="5" width="2" height="6.5" rx="1" fill="#fff"/><circle cx="10" cy="14.4" r="1.2" fill="#fff"/></svg>';

const bnPage = () =>
  typeof document === "undefined" ? true : document.documentElement.lang !== "en";

/** Light haptic tap; silently ignored where the device or browser has none. */
export function buzz(pattern: number | number[] = [14, 50, 14]) {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(pattern);
  } catch {
    /* no vibration support */
  }
}

/** The box that gets the red border: a bordered label/wrapper with one control, else the control itself. */
function frameOf(field: HTMLElement): HTMLElement {
  const holder = field.closest<HTMLElement>("[data-field-frame]") ?? field.closest("label");
  if (
    holder instanceof HTMLElement &&
    holder.querySelectorAll(controls).length === 1 &&
    (holder.hasAttribute("data-field-frame") ||
      parseFloat(getComputedStyle(holder).borderTopWidth) > 0)
  )
    return holder;
  return field;
}

function shake(el: HTMLElement) {
  el.classList.remove("ecory-field-shake");
  // Restart the animation even if it is still running.
  void el.offsetWidth;
  el.classList.add("ecory-field-shake");
  el.addEventListener("animationend", () => el.classList.remove("ecory-field-shake"), {
    once: true,
  });
}

/** Mark one control. Does not move focus; use flagFields for a whole form. */
export function markInvalid(field: Element | null, message?: string) {
  if (!(field instanceof HTMLElement)) return;
  clearInvalid(field);
  const text = message || (bnPage() ? "এই তথ্যটি সঠিকভাবে দিন" : "Please check this field");
  field.setAttribute("aria-invalid", "true");
  const frame = frameOf(field);
  frame.classList.add("ecory-field-invalid");
  const note = document.createElement("span");
  note.id = `ecory-field-error-${++nextErrorId}`;
  note.className = "ecory-field-error";
  note.setAttribute("role", "alert");
  note.innerHTML = ICON;
  const words = document.createElement("span");
  words.textContent = text;
  note.append(words);
  // Checkboxes sit inside a row; put the note after that row.
  const anchor =
    field instanceof HTMLInputElement && (field.type === "checkbox" || field.type === "radio")
      ? (field.closest("label") ?? field)
      : frame;
  anchor.insertAdjacentElement("afterend", note);
  field.dataset["ecoryErrorId"] = note.id;
  field.setAttribute(
    "aria-describedby",
    [field.getAttribute("aria-describedby"), note.id].filter(Boolean).join(" "),
  );
  shake(frame);
}

export function clearInvalid(field: Element) {
  const id = field.getAttribute("data-ecory-error-id");
  if (id) {
    document.getElementById(id)?.remove();
    const remaining = (field.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((value) => value && value !== id)
      .join(" ");
    if (remaining) field.setAttribute("aria-describedby", remaining);
    else field.removeAttribute("aria-describedby");
    field.removeAttribute("data-ecory-error-id");
  }
  if (!field.hasAttribute("aria-invalid")) return;
  field.removeAttribute("aria-invalid");
  field.classList.remove("ecory-field-invalid");
  const holder = field.closest("[data-field-frame], label");
  if (holder && !holder.querySelector('[aria-invalid="true"]'))
    holder.classList.remove("ecory-field-invalid");
}

export function clearAll(root: ParentNode | null | undefined = document) {
  root?.querySelectorAll('[aria-invalid="true"]').forEach(clearInvalid);
}

/** Put the cursor in the box without selecting or losing what was typed. */
export function focusKeepingText(field: HTMLElement) {
  field.focus({ preventScroll: true });
  const rect = field.getBoundingClientRect();
  if (rect.top < 90 || rect.bottom > window.innerHeight - 90)
    field.scrollIntoView({ block: "center", behavior: "smooth" });
  if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) {
    try {
      const end = field.value.length;
      field.setSelectionRange(end, end);
    } catch {
      /* email/number inputs do not support selection ranges */
    }
  }
}

/**
 * Show several field errors at once. Keys match a control's `data-check` value or its `name`.
 * Returns true when there was at least one error.
 */
export function flagFields(
  errors: Record<string, string | false | null | undefined>,
  root: ParentNode | null | undefined = document,
) {
  const scope = root ?? document;
  clearAll(scope);
  const found: HTMLElement[] = [];
  for (const [key, message] of Object.entries(errors)) {
    if (!message) continue;
    const field = scope.querySelector<HTMLElement>(
      `[data-check="${CSS.escape(key)}"], [name="${CSS.escape(key)}"]`,
    );
    if (!field) continue;
    markInvalid(field, message);
    found.push(field);
  }
  if (!found.length) return Object.values(errors).some(Boolean);
  buzz();
  found.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  focusKeepingText(found[0]!);
  return true;
}

/** Bangla/English message for the browser's own checks (required, type=email, pattern …). */
function nativeMessage(field: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) {
  const bn = bnPage();
  const v = field.validity;
  const custom =
    field.getAttribute(bn ? "data-error-bn" : "data-error-en") || field.getAttribute("data-error");
  if (custom) return custom;
  if (v.valueMissing) {
    if (field instanceof HTMLSelectElement)
      return bn ? "একটি অপশন বেছে নিন" : "Please choose an option";
    if (field instanceof HTMLInputElement && field.type === "checkbox")
      return bn ? "এগিয়ে যেতে টিক দিন" : "Please tick to continue";
    return bn ? "এই ঘরটি পূরণ করুন" : "Please fill in this field";
  }
  if (v.typeMismatch && field instanceof HTMLInputElement && field.type === "email")
    return bn ? "সঠিক ইমেইল দিন, যেমন name@gmail.com" : "Enter a valid email, e.g. name@gmail.com";
  if (
    v.patternMismatch &&
    field instanceof HTMLInputElement &&
    (field.type === "tel" || field.inputMode === "tel")
  )
    return bn ? "সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন" : "Enter a valid 11-digit mobile number";
  if (v.patternMismatch)
    return field.title || (bn ? "সঠিক ফরম্যাটে লিখুন" : "Please use the right format");
  if (v.tooShort && "minLength" in field)
    return bn
      ? `কমপক্ষে ${field.minLength} অক্ষর লিখুন`
      : `Use at least ${field.minLength} characters`;
  if (v.rangeUnderflow || v.rangeOverflow) return bn ? "সঠিক সংখ্যা দিন" : "Enter a valid number";
  return field.validationMessage;
}

/** Replace the browser's grey bubbles with the app's style for every form. Install once. */
export function installFieldValidation() {
  let batch: HTMLElement[] = [];
  let timer = 0;
  const invalid = (event: Event) => {
    const field = event.target;
    if (!(
      field instanceof HTMLInputElement ||
      field instanceof HTMLTextAreaElement ||
      field instanceof HTMLSelectElement
    ))
      return;
    event.preventDefault();
    markInvalid(field, nativeMessage(field));
    batch.push(field);
    // One buzz and one focus per submit, on the first wrong box.
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      const first = batch[0];
      batch = [];
      if (!first) return;
      buzz();
      focusKeepingText(first);
    }, 0);
  };
  const edit = (event: Event) => {
    if (event.target instanceof Element && event.target.hasAttribute("aria-invalid"))
      clearInvalid(event.target);
  };
  document.addEventListener("invalid", invalid, true);
  document.addEventListener("input", edit, true);
  document.addEventListener("change", edit, true);
  return () => {
    document.removeEventListener("invalid", invalid, true);
    document.removeEventListener("input", edit, true);
    document.removeEventListener("change", edit, true);
  };
}

/** Network failures shown in plain words instead of "TypeError: Failed to fetch". */
export function friendlyError(message: unknown) {
  const text =
    typeof message === "string" ? message : message instanceof Error ? message.message : "";
  const bn = bnPage();
  if (
    /failed to fetch|networkerror|load failed|network request failed|timed out|fetch failed/i.test(
      text,
    )
  )
    return bn
      ? "ইন্টারনেট সংযোগ পাওয়া যাচ্ছে না। নেট চালু আছে কিনা দেখে আবার চেষ্টা করুন।"
      : "No internet connection. Check your connection and try again.";
  return null;
}

let toastsPatched = false;
/** Every error toast: plain words for network failures, and the same light buzz as a wrong field. */
export function installFriendlyToasts() {
  if (toastsPatched) return;
  toastsPatched = true;
  void import("sonner").then(({ toast }) => {
    const original = toast.error;
    (toast as { error: typeof toast.error }).error = ((message, data) => {
      buzz(18);
      return original(friendlyError(message) ?? message, data);
    }) as typeof toast.error;
  });
}
