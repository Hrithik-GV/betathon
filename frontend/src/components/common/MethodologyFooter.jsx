export function MethodologyFooter() {
  return (
    <footer className="mt-8 border-t border-[#202420]/15 py-5 text-[11px] text-[#595E59]">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <span className="font-serif text-sm text-[#202420]">BODYVERSE</span>
          <span className="mx-2 text-[#202420]/25">·</span>
          <span>
            Interactive educational simulation exploring lifestyle-organ relationships. Not a clinical diagnostic tool.
          </span>
        </div>
        <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E827D]">
          Specimen: /models/human-body.glb · Endpoint: POST /api/lifestyle/analyze
        </div>
      </div>
    </footer>
  );
}
