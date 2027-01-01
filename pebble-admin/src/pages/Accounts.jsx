import { ArrowLeftRight, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MonthPicker from "../components/MonthPicker.jsx";
import Statement from "../components/Statement.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import { monthName } from "../utils/dates.js";
import { resolveAccountLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";
import { sizeFor } from "../utils/sizeFor.js";
import useMonth from "../utils/useMonth.js";

/** An archived account still shows in months when it had money or entries */
const isShown = ({ isArchived, statement }) => !isArchived || Object.values(statement).some((amount) => amount !== 0);

export default function Accounts() {
  const [month, setMonth] = useMonth();
  const { accounts, loading, error, fetchAccounts } = useAccountStore();
  const { kinds, fetchKinds } = useAccountKindStore();
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    fetchAccounts(month);
    if (kinds.length === 0) fetchKinds();
  }, [month, fetchAccounts, kinds.length, fetchKinds]);

  const shown = accounts.filter(isShown);
  const archived = accounts.filter(({ isArchived }) => isArchived);
  const selected = shown.find(({ _id }) => _id === selectedId) ?? shown[0];
  const totalText = formatMoney(shown.reduce((total, { statement }) => total + statement.closing, 0));

  return (
    <div className="flex flex-col gap-3.5">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold tracking-tight">Accounts</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {loading && (
        <div className="grid gap-4 lg:grid-cols-2" aria-busy="true" aria-label="Loading">
          <SkeletonBlock className="h-56" />
          <SkeletonBlock className="h-64" />
        </div>
      )}
      {!loading && !error && shown.length === 0 && (
        <p className="surface-card p-6 text-center text-muted">You had no accounts in {monthName(month)} yet.</p>
      )}

      {!loading && selected && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2.5">
            <div className="flex flex-wrap items-end justify-between gap-2.5 pb-1">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-muted">All accounts</p>
                <p className={`money-num ${sizeFor(totalText, ["text-[40px]", "text-4xl", "text-[28px]", "text-2xl"])} leading-11 font-extrabold tracking-tighter`}>
                  {totalText}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {!selected.isArchived && (
                  <Link
                    to="/add"
                    state={{ type: "expense", accountId: selected._id }}
                    aria-label={`Add entry from ${selected.name}`}
                    className="flex h-11 shrink-0 items-center gap-1.5 rounded-full border border-ink/[0.08] bg-white px-3.5 text-sm font-bold text-ink shadow-sm transition-all duration-150 hover:bg-mist active:scale-95"
                  >
                    <Plus className="size-4" aria-hidden="true" /> Entry
                  </Link>
                )}
                <Link
                  to="/add"
                  state={{ type: "transfer", accountId: selected.isArchived ? undefined : selected._id }}
                  className="flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-ink px-4 text-sm font-bold text-white shadow-sm transition-all duration-150 hover:opacity-90 active:scale-95"
                >
                  <ArrowLeftRight className="size-4" aria-hidden="true" /> Transfer
                </Link>
              </div>
            </div>

            {shown.map((account) => {
              const { Icon, className, label, hint } = resolveAccountLook(account.type, kinds);
              const isSelected = account._id === selected._id;
              return (
                <button
                  key={account._id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(account._id)}
                  className={`flex items-center justify-between gap-3 rounded-[28px] border-2 px-4 py-3.5 text-left transition-all duration-150 active:scale-[0.99] ${className} ${
                    isSelected ? "border-ink shadow-[0_8px_20px_-8px_rgba(30,38,36,0.28)]" : "border-transparent hover:-translate-y-0.5 hover:shadow-sm"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white/65">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-base leading-6 font-extrabold sm:text-lg">{account.name}</span>
                        <span className="shrink-0 rounded-full bg-white/65 px-2 py-0.5 text-[11px] font-bold text-ink/80">
                          {account.isArchived ? "Archived" : label}
                        </span>
                      </span>
                      <span className="block truncate text-[13px] text-ink/75">{account.purpose || hint}</span>
                    </span>
                  </span>
                  <span className="money-num shrink-0 text-lg font-extrabold tracking-tight sm:text-xl">{formatMoney(account.statement.closing)}</span>
                </button>
              );
            })}
            <Link
              to="/accounts/new"
              className="flex h-12 items-center justify-center rounded-full border border-ink/[0.06] bg-stone/80 font-bold transition-colors hover:bg-stone"
            >
              Add another account
            </Link>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <Statement account={selected} month={month} kinds={kinds} />
            {archived.length > 0 && (
              <section className="surface-card divide-y divide-mist px-5 py-3">
                <h2 className="pb-2 font-extrabold">Archived</h2>
                {archived.map(({ _id, name }) => (
                  <Link key={_id} to={`/accounts/${_id}`} className="flex h-11 items-center justify-between gap-3">
                    <span className="truncate">{name}</span>
                    <span className="font-bold text-river">Open</span>
                  </Link>
                ))}
              </section>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
