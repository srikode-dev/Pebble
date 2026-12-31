import { ChartColumn, CreditCard, House, List, Plus, Settings } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import PebbleLogo from "./ui/PebbleLogo.jsx";

const HOME = { to: "/", label: "Home", Icon: House };
const HISTORY = { to: "/history", label: "History", Icon: List };
const ACCOUNTS = { to: "/accounts", label: "Accounts", Icon: CreditCard };
const REPORTS = { to: "/reports", label: "Reports", Icon: ChartColumn };
const SETTINGS = { to: "/settings", label: "Settings", Icon: Settings };

function BottomLink({ to, label, Icon }) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        `flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-semibold ${isActive ? "text-white" : "text-[#aeb6b1]"}`
      }
    >
      <Icon className="size-[22px]" aria-hidden="true" />
      {label}
    </NavLink>
  );
}

function SideLink({ to, label, Icon }) {
  return (
    <NavLink
      to={to}
      end={to === "/"}
      className={({ isActive }) =>
        `flex h-12 items-center gap-3 rounded-2xl px-3.5 font-bold ${isActive ? "bg-white/10 text-white" : "text-[#c3cac6]"}`
      }
    >
      <Icon className="size-[22px]" aria-hidden="true" />
      {label}
    </NavLink>
  );
}

/** Phone: floating bar at the bottom. Computer: menu on the left. */
export default function Layout() {
  return (
    <div className="min-h-dvh lg:flex">
      <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-58 shrink-0 flex-col gap-1.5 bg-ink p-4 pt-7 lg:flex">
        <span className="flex items-center gap-2.5 px-2.5 pb-5 text-2xl font-extrabold tracking-tight text-white">
          <PebbleLogo onDark className="size-10" /> Pebble
        </span>
        {[HOME, HISTORY, ACCOUNTS, REPORTS].map((item) => (
          <SideLink key={item.to} {...item} />
        ))}
        <Link to="/add" className="mt-3 flex h-13 items-center justify-center gap-2 rounded-full bg-amber font-extrabold">
          <Plus className="size-5" aria-hidden="true" /> Add entry
        </Link>
        <div className="mt-auto"><SideLink {...SETTINGS} /></div>
      </nav>

      <main className="mx-auto w-full max-w-md px-5 pt-5 pb-44 lg:max-w-5xl lg:px-9 lg:pt-7">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] mx-auto grid h-18 max-w-md grid-cols-5 items-center rounded-[28px] bg-ink px-1.5 lg:hidden"
      >
        <BottomLink {...HOME} />
        <BottomLink {...HISTORY} />
        <Link to="/add" aria-label="Add entry" className="pebble flex h-[54px] w-[58px] items-center justify-center justify-self-center bg-amber">
          <Plus className="size-7" strokeWidth={2.4} aria-hidden="true" />
        </Link>
        <BottomLink {...ACCOUNTS} />
        <BottomLink {...REPORTS} />
      </nav>
    </div>
  );
}
