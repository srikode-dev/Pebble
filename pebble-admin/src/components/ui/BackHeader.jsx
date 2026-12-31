import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

/** Page title with a back button. backName is read aloud, for example "Back to Settings". */
export default function BackHeader({ title, to, backName }) {
  return (
    <header className="flex items-center gap-2.5">
      <Link to={to} aria-label={`Back to ${backName}`} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white">
        <ArrowLeft className="size-[22px]" aria-hidden="true" />
      </Link>
      <h1 className="text-[26px] font-extrabold tracking-tight">{title}</h1>
    </header>
  );
}
