import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

/** Page title with a back button. backName is read aloud, for example "Back to Settings". */
export default function BackHeader({ title, to, backName }) {
  return (
    <header className="flex items-center gap-3">
      <Link
        to={to}
        aria-label={`Back to ${backName}`}
        className="flex size-11 shrink-0 items-center justify-center rounded-full border border-ink/[0.07] bg-white shadow-[0_2px_8px_rgba(30,38,36,0.05)] transition-all duration-150 hover:bg-white/80 active:scale-95"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
      </Link>
      <h1 className="text-[26px] font-extrabold tracking-tight">{title}</h1>
    </header>
  );
}
