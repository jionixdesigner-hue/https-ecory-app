let nextErrorId = 0;
const controls = "input,textarea,select";
/** Target one control; do not paint a group containing other valid controls. */
export function markInvalid(field: Element | null, message = "এই তথ্যটি সঠিকভাবে দিন") {
  if (!(field instanceof HTMLElement)) return;
  clearInvalid(field);
  field.setAttribute("aria-invalid", "true");
  const label = field.closest("label");
  const wrapper = label && label.querySelectorAll(controls).length === 1 &&
    parseFloat(getComputedStyle(label).borderTopWidth) > 0 ? label : field;
  wrapper.classList.add("ecory-field-invalid");
  const feedback = document.createElement("span");
  feedback.id = `ecory-field-error-${++nextErrorId}`;
  feedback.className = "ecory-field-error";
  feedback.textContent = message;
  wrapper.insertAdjacentElement("afterend", feedback);
  field.dataset["ecoryErrorId"] = feedback.id;
  field.setAttribute("aria-describedby", [field.getAttribute("aria-describedby"), feedback.id].filter(Boolean).join(" "));
}
export function clearInvalid(field: Element) {
  const id = field.getAttribute("data-ecory-error-id");
  if (id) {
    document.getElementById(id)?.remove();
    const remaining = (field.getAttribute("aria-describedby") || "").split(/\s+/).filter(value => value && value !== id).join(" ");
    if (remaining) field.setAttribute("aria-describedby", remaining);
    else field.removeAttribute("aria-describedby");
    field.removeAttribute("data-ecory-error-id");
  }
  field.removeAttribute("aria-invalid");
  field.removeAttribute("aria-description");
  field.classList.remove("ecory-field-invalid");
  const label = field.closest("label");
  if (!label?.querySelector('[aria-invalid="true"]')) label?.classList.remove("ecory-field-invalid");
}
export function installFieldValidation() {
  const invalid = (event: Event) => {
    const field = event.target;
    if (field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement)
      markInvalid(field, field.validationMessage);
  };
  const edit = (event: Event) => {
    if (event.target instanceof Element) clearInvalid(event.target);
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
