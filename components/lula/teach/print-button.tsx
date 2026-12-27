"use client";

export function PrintButton() {
  return (
    <button type="button" className="lula-btn mt-8 print:hidden" onClick={() => window.print()}>
      Print or save
    </button>
  );
}
