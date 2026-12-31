import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import { today } from "../utils/dates.js";
import { accountLook } from "../utils/looks.js";
import { toPaise } from "../utils/money.js";

const HINTS = { daily: "Income and daily spend", savings: "Money you set aside", cash: "In your wallet" };

const START_CARDS = [
  { key: 1, type: "daily", name: "Salary", balance: "" },
  { key: 2, type: "savings", name: "Savings", balance: "" },
  { key: 3, type: "cash", name: "Cash", balance: "" },
];

/** First-time setup: today's balance of every account. The first card is always the daily account. */
export default function Setup() {
  const { user, refreshUser } = useAuthStore();
  const { createAccount } = useAccountStore();
  const [cards, setCards] = useState(START_CARDS);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Setup may already be finished on another device
  useEffect(() => {
    refreshUser().catch(() => {}); // not reachable: saving will show the message
  }, [refreshUser]);

  if (user.defaultAccountId && !saving) return <Navigate to="/" replace />;

  const change = (key, changes) =>
    setCards((current) => current.map((card) => (card.key === key ? { ...card, ...changes } : card)));

  const addCard = () => setCards([...cards, { key: Date.now(), type: "daily", name: "", balance: "", isExtra: true }]);
  const removeCard = (key) => setCards(cards.filter((card) => card.key !== key));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);

    for (const { key, name, type, balance, isSaved } of cards) {
      if (isSaved) continue; // saved in an earlier try, so don't create it twice
      const result = await createAccount({ name, type, openingBalance: toPaise(balance), openingDate: today() });
      if (!result.success) {
        setError(`${name}: ${result.message}`);
        setSaving(false);
        return;
      }
      change(key, { isSaved: true });
    }

    try {
      await refreshUser(); // now has a default account, so this page moves on to Home
    } catch {
      setError("Your accounts are saved. Please try again to continue.");
    }
    setSaving(false);
  };

  return (
    <main className="mx-auto max-w-md px-5 pt-7 pb-6">
      <form onSubmit={handleSubmit} className="flex min-h-[calc(100dvh-3.25rem)] flex-col gap-3">
        <PebbleLogo className="size-12" />
        <h1 className="pt-2 text-[34px] leading-tight font-extrabold tracking-tighter">How much is in each account today?</h1>
        <p className="pb-3 text-muted">The app counts from here. You only do this once.</p>

        {cards.map(({ key, type, name, balance, isExtra, isSaved }, index) => (
          <fieldset key={key} disabled={saving || isSaved} className={`rounded-[28px] p-4 ${accountLook(type).className}`}>
            <legend className="sr-only">{name || "New account"}</legend>
            {isExtra && (
              <label className="flex flex-col gap-1 pb-3 text-[13px] font-semibold">
                Kind of account
                <select
                  value={type}
                  onChange={(event) => change(key, { type: event.target.value })}
                  className="h-12 rounded-2xl border-[1.5px] border-[#6e7771] bg-white px-3 text-base"
                >
                  <option value="daily">Daily, such as a bank account</option>
                  <option value="savings">Savings</option>
                  <option value="cash">Cash</option>
                </select>
              </label>
            )}
            <div className="grid grid-cols-[4fr_3fr] items-end gap-2.5">
              <Field
                label={isExtra ? "Name" : HINTS[type]}
                value={name}
                onChange={(event) => change(key, { name: event.target.value })}
                maxLength={40}
                required
              />
              <Field
                label="Balance in ₹"
                value={balance}
                onChange={(event) => change(key, { balance: event.target.value })}
                inputMode="decimal"
                placeholder="0"
                pattern="[0-9,]*([.][0-9]{1,2})?"
                title="An amount such as 2000 or 2,000.50"
                autoComplete="off"
                className="text-right"
              />
            </div>
            {index > 0 && !isSaved && (
              <button type="button" onClick={() => removeCard(key)} aria-label={`Remove ${name || "this account"}`} className="-mb-3 h-11 text-[13px] font-bold underline">
                Remove
              </button>
            )}
            {isSaved && <p className="pt-2 text-[13px] font-semibold">Saved</p>}
          </fieldset>
        ))}

        <button type="button" onClick={addCard} disabled={saving} className="h-13 rounded-full bg-stone font-bold">Add another account</button>
        {error && <p role="alert" className="font-semibold text-warn">{error}</p>}
        <div className="mt-auto pt-6">
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Start tracking"}</Button>
        </div>
      </form>
    </main>
  );
}
