"use client";

export default function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="rounded bg-[#231d18] px-4 py-2 font-semibold text-[#f4efe6] hover:bg-[#3a312a]">
      Print or save as PDF
    </button>
  );
}
