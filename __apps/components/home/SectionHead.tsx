import Decrypt from "../Decrypt";

/** Section header: big mono number, title, right-aligned meta, maroon underline accent. */
export default function SectionHead({ num, title, meta }: { num: string; title: string; meta: string }) {
  return (
    <div
      data-decrypt-scope
      className="section-pad relative grid grid-cols-[auto_1fr] md:grid-cols-[auto_1fr_auto] items-end gap-x-5 gap-y-2 border-b border-ink pt-9 pb-5 after:absolute after:left-5 md:after:left-10 after:-bottom-px after:h-[3px] after:w-16 after:bg-maroon"
    >
      <span className="font-mono text-4xl md:text-5xl font-bold leading-none">{num}</span>
      <h2 className="text-2xl md:text-4xl font-bold leading-none tracking-tight uppercase">
        <Decrypt text={title} />
      </h2>
      <span className="col-span-2 md:col-span-1 font-mono text-[11px] uppercase text-muted md:text-right">{meta}</span>
    </div>
  );
}
