import { ChartColumn, CreditCard, House, List, Plus, Settings } from "lucide-react";
import { Link, NavLink, Outlet } from "react-router-dom";
import useAuthStore from "../store/authStore.js";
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
        `flex h-13 flex-col items-center justify-center gap-0.5 rounded-2xl text-[11px] font-bold transition-all duration-150 ${
          isActive ? "bg-white/10 text-white" : "text-[#aeb6b1] hover:text-white/85"
        }`
      }
    >
      <Icon className="size-5" aria-hidden="true" />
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
        `flex h-11.5 items-center gap-3 rounded-2xl px-3.5 text-[15px] font-bold transition-all duration-150 ${
          isActive
            ? "bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            : "text-[#c3cac6] hover:bg-white/[0.05] hover:text-white"
        }`
      }
    >
      <Icon className="size-5" aria-hidden="true" />
      {label}
    </NavLink>
  );
}

/** Phone: floating frosted dock at the bottom. Computer: sidebar on the left. */
export default function Layout() {
  const { user } = useAuthStore();

  return (
    <div className="min-h-dvh lg:flex">
      <nav aria-label="Main" className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1.5 border-r border-white/[0.06] bg-ink p-4 pt-7 lg:flex">
        <Link to="/" className="flex items-center gap-2.5 px-2.5 pb-6 text-2xl font-extrabold tracking-tight text-white">
          <PebbleLogo onDark className="size-9" /> Pebble
        </Link>
        {[HOME, HISTORY, ACCOUNTS, REPORTS].map((item) => (
          <SideLink key={item.to} {...item} />
        ))}
        <Link
          to="/add"
          className="mt-4 flex h-13 items-center justify-center gap-2 rounded-full bg-amber font-extrabold text-ink shadow-[0_8px_20px_-6px_rgba(242,200,121,0.5)] transition-all duration-150 hover:brightness-105 active:scale-[0.98]"
        >
          <Plus className="size-5" strokeWidth={2.5} aria-hidden="true" /> Add entry
        </Link>
        <div className="mt-auto flex flex-col gap-2 border-t border-white/10 pt-3">
          <SideLink {...SETTINGS} />
          {user && (
            <div className="flex items-center gap-2.5 px-3 py-1.5 text-xs text-[#aeb6b1]">
              <span className="pebble flex size-7 shrink-0 items-center justify-center bg-white/12 text-xs font-extrabold text-white" aria-hidden="true">
                {user.name[0].toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-bold text-white/90">{user.name}</span>
                <span className="block truncate capitalize">{user.role}</span>
              </span>
            </div>
          )}
        </div>
      </nav>

      <main className="mx-auto w-full max-w-md px-4 pt-4 pb-28 sm:px-5 lg:max-w-5xl lg:px-9 lg:pt-8 lg:pb-14">
        <Outlet />
      </main>

      <nav
        aria-label="Main"
        className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 mx-auto grid h-18 max-w-md grid-cols-5 items-center gap-1 rounded-[28px] border border-white/10 bg-ink/95 px-2 shadow-[0_14px_34px_-6px_rgba(30,38,36,0.38)] backdrop-blur-md lg:hidden"
      >
        <BottomLink {...HOME} />
        <BottomLink {...HISTORY} />
        <Link
          to="/add"
          aria-label="Add entry"
          className="pebble flex h-[54px] w-[58px] items-center justify-center justify-self-center bg-amber text-ink shadow-[0_6px_16px_-2px_rgba(242,200,121,0.55)] transition-transform duration-150 active:scale-95"
        >
          <Plus className="size-7" strokeWidth={2.5} aria-hidden="true" />
        </Link>
        <BottomLink {...ACCOUNTS} />
        <BottomLink {...REPORTS} />
      </nav>
    </div>
  );
}
