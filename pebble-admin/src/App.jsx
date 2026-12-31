import Button from "./components/ui/Button.jsx";
import Field from "./components/ui/Field.jsx";
import PebbleLogo from "./components/ui/PebbleLogo.jsx";
import { dayLabel, monthName, today } from "./utils/dates.js";
import { accountLook, categoryLook } from "./utils/looks.js";
import { formatMoney } from "./utils/money.js";

const ACCOUNTS = [["daily", "Salary", 1336000], ["savings", "Savings", 1800000], ["cash", "Cash", 104000]];
const CATEGORIES = ["food", "groceries", "travel", "bills", "shopping", "health", "recharge", "home", "salary", "other"];

// A preview of the Pebble look. Phase A3 replaces this file with the real pages.
export default function App() {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-5">
      <header className="flex items-center gap-3">
        <PebbleLogo />
        <h1 className="text-[28px] font-extrabold tracking-tight">{monthName(today().slice(0, 7))}</h1>
      </header>

      <section className="rounded-[32px] bg-river p-5 text-white">
        <p>You can spend today</p>
        <p className="text-6xl font-extrabold tracking-tighter">{formatMoney(74200)}</p>
        <p className="pt-3 text-amber">{dayLabel(today())}</p>
      </section>

      <section className="grid grid-cols-3 gap-2.5">
        {ACCOUNTS.map(([type, name, balance]) => {
          const { Icon, className } = accountLook(type);
          return (
            <div key={type} className={`rounded-3xl p-3.5 ${className}`}>
              <Icon size={20} aria-hidden="true" />
              <p className="pt-4 text-[13px]">{name}</p>
              <p className="font-extrabold">{formatMoney(balance)}</p>
            </div>
          );
        })}
      </section>

      <section className="grid grid-cols-5 gap-3 rounded-[28px] bg-white p-4">
        {CATEGORIES.map((key) => {
          const { Icon, className } = categoryLook(key);
          return (
            <span key={key} className={`pebble grid size-11 place-items-center ${className}`}>
              <Icon size={20} aria-hidden="true" />
            </span>
          );
        })}
      </section>

      <Field label="Email" type="email" placeholder="you@example.com" />
      <Button>Log in</Button>
      <Button look="quiet">Cancel</Button>
    </main>
  );
}
