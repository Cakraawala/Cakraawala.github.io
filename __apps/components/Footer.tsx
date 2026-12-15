import Decrypt from "./Decrypt";
import { SOCIALS } from "@/data/profile";

/** Global footer / contact block, shown on every page. */
export default function Footer() {
  return (
    <footer id="contact" className="section-pad border-t border-ink pt-10 pb-6">
      <div className="grid gap-8 md:grid-cols-[1.4fr_1fr]">
        <div data-decrypt-scope>
          <p className="label-mono mb-4">{"// 04_CONTACT"}</p>
          <p className="text-3xl md:text-[2.6rem] font-bold leading-none tracking-tight">
            <Decrypt text="LET'S BUILD SOMETHING." />
          </p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 md:flex-col md:items-end font-mono text-sm">
          {SOCIALS.map((s) => (
            <li key={s.label}>
              <a
                href={s.href}
                target={s.href.startsWith("http") ? "_blank" : undefined}
                rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="uppercase border-b border-transparent hover:text-maroon hover:border-maroon transition-colors"
              >
                {s.label} ↗
              </a>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-8 border-t border-ink pt-4 font-mono text-[10px] uppercase text-muted">
        Build v3.0.0 {"//"} Next.js static export {"//"} © {new Date().getFullYear()} Cakraawala
      </p>
    </footer>
  );
}
