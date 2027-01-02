import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import AmountField from "../components/ui/AmountField.jsx";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import KindSelect from "../components/ui/KindSelect.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import { today } from "../utils/dates.js";
import { accountLook, isCreditKind } from "../utils/looks.js";
import { toPaise } from "../utils/money.js";

const START_CARDS = [
  { key: 1, type: "daily", name: "Daily Bank", purpose: "Daily spends", balance: "", creditLimit: "" },
  { key: 2, type: "savings", name: "Savings", purpose: "", balance: "", creditLimit: "" },
  { key: 3, type: "cash", name: "Cash", purpose: "", balance: "", creditLimit: "" },
];

/** First-time setup: today's balance of every account. Pick any account kinds you use. */
export default function Setup() {
  const { user, refreshUser, setDefaultAccount, logout } = useAuthStore();
  const { createAccount } = useAccountStore();
  const { kinds, fetchKinds } = useAccountKindStore();
  const [cards, setCards] = useState(START_CARDS);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // Setup may already be finished on another device
  useEffect(() => {
    refreshUser().catch(() => {}); // not reachable: saving will show the message
    fetchKinds();
  }, [refreshUser, fetchKinds]);

  if (user.defaultAccountId && !saving) return <Navigate to="/" replace />;

  const change = (key, changes) =>
    setCards((current) => current.map((card) => (card.key === key ? { ...card, ...changes } : card)));

  const addCard = () => setCards([...cards, { key: Date.now(), type: "holding", name: "", purpose: "", balance: "", creditLimit: "", isExtra: true }]);
  const removeCard = (key) => setCards(cards.filter((card) => card.key !== key));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      let preferredDefaultId = null;
      let anySavedId = null;
      for (const { key, name, type, purpose, balance, creditLimit, isSaved, savedId } of cards) {
        const isCredit = isCreditKind(type, kinds);
        if (isSaved) {
          if (!preferredDefaultId && savedId && !isCredit) preferredDefaultId = savedId;
          if (!anySavedId && savedId) anySavedId = savedId;
          continue; // saved in an earlier try, so don't create it twice
        }
        const result = await createAccount({
          name,
          type,
          purpose,
          openingBalance: isCredit ? -toPaise(balance) : toPaise(balance),
          creditLimit: isCredit ? (toPaise(creditLimit) || null) : null,
          openingDate: today(),
        });
        if (!result.success) {
          setError(`${name}: ${result.message}`);
          return;
        }
        const createdId = result.account?._id;
        if (!preferredDefaultId && createdId && !isCredit) preferredDefaultId = createdId;
        if (!anySavedId && createdId) anySavedId = createdId;
        change(key, { isSaved: true, savedId: createdId });
      }

      await refreshUser();
      const fallbackDefaultId = preferredDefaultId || anySavedId;
      // If no "daily" account was added, set the first non-credit (or any) account as default so setup completes
      if (!useAuthStore.getState().user?.defaultAccountId && fallbackDefaultId) {
        await setDefaultAccount(fallbackDefaultId);
      }
    } catch {
      setError("Your accounts are saved. Please try again to continue.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-md px-5 pt-7 pb-6">
      <form onSubmit={handleSubmit} className="flex min-h-[calc(100dvh-3.25rem)] flex-col gap-3.5">
        <PebbleLogo className="size-12" />
        <h1 className="pt-1 text-[34px] leading-tight font-extrabold tracking-tighter">How much is in each account today?</h1>
        <p className="pb-2 text-muted">Add your banks, cash, or credit cards. You can add or change them anytime.</p>

        {cards.map(({ key, type, name, purpose, balance, creditLimit, isSaved }, index) => {
          const isCredit = isCreditKind(type, kinds);
          return (
            <fieldset
              key={key}
              disabled={saving || isSaved}
              className={`flex flex-col gap-2.5 rounded-[28px] border border-ink/[0.06] p-4 shadow-[0_2px_10px_rgba(30,38,36,0.04)] ${accountLook(type).className}`}
            >
              <legend className="sr-only">{name || "New account"}</legend>
              <KindSelect value={type} onChange={(kind) => change(key, { type: kind })} disabled={saving || isSaved} />
              <div className="grid grid-cols-[4fr_3fr] items-end gap-2.5">
                <Field
                  label="Account name"
                  placeholder={isCredit ? "e.g. HDFC Card" : "e.g. Bank of India"}
                  value={name}
                  onChange={(event) => change(key, { name: event.target.value })}
                  maxLength={40}
                  required
                />
                <AmountField
                  label={isCredit ? "Credit used in ₹" : "Balance in ₹"}
                  value={balance}
                  onChange={(event) => change(key, { balance: event.target.value })}
                />
              </div>
              {isCredit && (
                <AmountField
                  label="Credit limit in ₹ (optional)"
                  placeholder="No limit"
                  value={creditLimit}
                  onChange={(event) => change(key, { creditLimit: event.target.value })}
                />
              )}
              <Field
                label="Purpose (optional)"
                placeholder={accountLook(type).hint}
                value={purpose}
                onChange={(event) => change(key, { purpose: event.target.value })}
                maxLength={40}
              />
              {index > 0 && !isSaved && (
                <button type="button" onClick={() => removeCard(key)} aria-label={`Remove ${name || "this account"}`} className="-mb-2 self-start text-[13px] font-bold underline">
                  Remove
                </button>
              )}
              {isSaved && <p className="text-[13px] font-semibold">Saved</p>}
            </fieldset>
          );
        })}

        <button
          type="button"
          onClick={addCard}
          disabled={saving}
          className="h-13 rounded-full border border-ink/[0.06] bg-stone/80 font-bold transition-colors hover:bg-stone"
        >
          Add another account
        </button>
        {error && <p role="alert" className="rounded-2xl bg-warn/10 px-3.5 py-2.5 text-sm font-semibold text-warn">{error}</p>}
        <div className="mt-auto pt-4">
          <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Start tracking"}</Button>
          <button type="button" onClick={logout} disabled={saving} className="h-11 w-full pt-2 text-sm font-bold text-muted hover:text-ink">Log out</button>
        </div>
      </form>
    </main>
  );
}
