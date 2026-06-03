// Visual indicator for required form fields. Decorative only — the input's
// `required` attribute is what screen readers and the browser enforce.
export function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-0.5 text-rose-600">
      *
    </span>
  );
}
