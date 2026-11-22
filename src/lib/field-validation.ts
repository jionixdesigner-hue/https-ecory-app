/** Shared visual feedback; native constraints remain the source of truth. */
export function markInvalid(field: Element | null, message = "Please check this field") {
  if (!(field instanceof HTMLElement)) return;
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("aria-description", message);
  field.closest("label")?.classList.add("ecory-field-invalid");
}
export function clearInvalid(field: Element) {
  field.removeAttribute("aria-invalid");
  field.removeAttribute("aria-description");
  field.closest("label")?.classList.remove("ecory-field-invalid");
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
