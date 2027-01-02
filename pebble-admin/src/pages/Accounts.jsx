import { ArrowLeftRight, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import MonthPicker from "../components/MonthPicker.jsx";
import Statement from "../components/Statement.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import { monthName } from "../utils/dates.js";
import { creditUsed, isCreditAccount, resolveAccountLook } from "../utils/looks.js";
import { formatMoney, formatRounded } from "../utils/money.js";
import { sizeFor } from "../utils/sizeFor.js";
import useMonth from "../utils/useMonth.js";

/** An archived account still shows in months when it had money or entries */
const isShown = ({ isArchived, statement }) => !isArchived || Object.values(statement).some((amount) => amount !== 0);

export default function Accounts() {
  const [month, setMonth] = useMonth();
  const location = useLocation();
  const { user } = useAuthStore();
  const { accounts, loading, error, fetchAccounts } = useAccountStore();
  const { kinds, fetchKinds } = useAccountKindStore();
  const [selectedId, setSelectedId] = useState(() => location.state?.accountId ?? null);

  useEffect(() => {
    fetchAccounts(month);
    if (kinds.length === 0) fetchKinds();
  }, [month, fetchAccounts, kinds.length, fetchKinds]);

  const shown = accounts.filter(isShown);
  const archived = accounts.filter(({ isArchived }) => isArchived);
  const selected = shown.find(({ _id }) => _id === selectedId) ?? shown[0];
  const cashShown = shown.filter((account) => !isCreditAccount(account, kinds));
  const creditShown = shown.filter((account) => isCreditAccount(account, kinds));
  const totalText = formatMoney(cashShown.reduce((total, { statement }) => total + statement.closing, 0));
  const creditUsedTotal = creditShown.reduce((total, { statement }) => total + creditUsed(statement.closing), 0);
  const selectedIsCredit = selected ? isCreditAccount(selected, kinds) : false;
  const payFromId =
    cashShown.find((account) => !account.isArchived && account._id === user.defaultAccountId)?._id ??
    cashShown.find((account) => !account.isArchived)?._id;
  const transferState = selectedIsCredit
    ? { type: "transfer", accountId: payFromId, toAccountId: selected._id }
    : { type: "transfer", accountId: selected?.isArchived ? undefined : selected?._id };

  return (
    <div className="flex flex-col gap-3">
      <header className="flex items-center justify-between gap-2.5">
        <h1 className="text-[26px] font-extrabold tracking-tight sm:text-[28px]">Accounts</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {loading && (
        <div className="grid gap-3.5 lg:grid-cols-2" aria-busy="true" aria-label="Loading">
          <SkeletonBlock className="h-44" />
          <SkeletonBlock className="h-56" />
        </div>
      )}
      {!loading && !error && shown.length === 0 && (
        <p className="surface-card p-6 text-center text-muted">You had no accounts in {monthName(month)} yet.</p>
      )}

      {!loading && selected && (
        <div className="grid items-start gap-3.5 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2.5">
            {/* Compact total + quick actions bar */}
            <div className="surface-card flex flex-wrap items-center justify-between gap-2.5 px-4 py-3.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-muted">All accounts</p>
                <p className={`money-num ${sizeFor(totalText, ["text-[32px]", "text-[28px]", "text-2xl", "text-xl"])} leading-9 font-extrabold tracking-tighter`}>
                  {totalText}
                </p>
                {creditShown.length > 0 && (
                  <p className="money-num text-xs font-semibold text-muted">
                    Credit used: <span className="font-bold text-ink">{formatMoney(creditUsedTotal)}</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {!selected.isArchived && (
                  <Link
                    to="/add"
                    state={{ type: "expense", accountId: selected._id }}
                    aria-label={`Add entry from ${selected.name}`}
                    className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-mist px-3 text-xs font-bold text-ink transition-colors hover:bg-stone/80 active:scale-95 sm:text-sm"
                  >
                    <Plus className="size-4" aria-hidden="true" /> Entry
                  </Link>
                )}
                <Link
                  to="/add"
                  state={transferState}
                  className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-ink px-3.5 text-xs font-bold text-white shadow-sm transition-all hover:opacity-90 active:scale-95 sm:text-sm"
                >
                  <ArrowLeftRight className="size-3.5" aria-hidden="true" /> {selectedIsCredit && !selected.isArchived ? "Pay bill" : "Transfer"}
                </Link>
              </div>
            </div>

            {/* 2-column compact cards on mobile so statement stays immediately visible below */}
            <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-1">
              {shown.map((account) => {
                const { Icon, className, label, hint } = resolveAccountLook(account.type, kinds);
                const isCredit = isCreditAccount(account, kinds);
                const isSelected = account._id === selected._id;
                const displayAmount = isCredit ? creditUsed(account.statement.closing) : account.statement.closing;
                const mobileBalance = formatRounded(displayAmount);
                return (
                  <button
                    key={account._id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedId(account._id)}
                    className={`flex flex-col justify-between gap-2 rounded-3xl border-2 p-3.5 text-left transition-all duration-150 active:scale-[0.98] lg:flex-row lg:items-center lg:gap-3 lg:rounded-[28px] lg:px-4.5 lg:py-3.5 ${className} ${
                      isSelected ? "border-ink shadow-[0_6px_18px_-6px_rgba(30,38,36,0.28)]" : "border-transparent hover:shadow-sm"
                    }`}
                  >
                    <span className="flex min-w-0 items-center justify-between gap-2 lg:flex-1 lg:justify-start lg:gap-3">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-white/65 lg:size-10 lg:rounded-2xl">
                        <Icon className="size-[18px] lg:size-5" aria-hidden="true" />
                      </span>
                      <span className="truncate rounded-full bg-white/65 px-2 py-0.5 text-[10px] font-bold text-ink/80 lg:hidden">
                        {account.isArchived ? "Archived" : label}
                      </span>
                      <span className="hidden min-w-0 lg:block">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-lg leading-6 font-extrabold">{account.name}</span>
                          <span className="shrink-0 rounded-full bg-white/65 px-2 py-0.5 text-[11px] font-bold text-ink/80">
                            {account.isArchived ? "Archived" : label}
                          </span>
                        </span>
                        <span className="block truncate text-[13px] text-ink/75">{account.purpose || hint}</span>
                      </span>
                    </span>

                    <span className="flex flex-col lg:hidden">
                      <span className="truncate text-[13px] font-bold text-ink/90">{account.name}</span>
                      <span className="money-num text-lg leading-6 font-extrabold tracking-tight">
                        {mobileBalance}
                        {isCredit && <span className="pl-1 text-[11px] font-semibold text-ink/70">used</span>}
                      </span>
                    </span>

                    <span className="hidden shrink-0 text-right lg:block">
                      <span className="money-num block text-xl font-extrabold tracking-tight">
                        {formatMoney(displayAmount)}
                      </span>
                      {isCredit && (
                        <span className="money-num block text-[11px] font-bold text-ink/70">
                          {account.creditLimit != null ? `of ${formatMoney(account.creditLimit)}` : "credit used"}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            <Link
              to="/accounts/new"
              className="flex h-11 items-center justify-center rounded-full border border-ink/[0.06] bg-stone/80 text-sm font-bold transition-colors hover:bg-stone"
            >
              Add another account
            </Link>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <Statement account={selected} month={month} kinds={kinds} />
            {archived.length > 0 && (
              <section className="surface-card divide-y divide-mist px-4.5 py-2.5">
                <h2 className="pb-1.5 text-sm font-extrabold">Archived</h2>
                {archived.map(({ _id, name }) => (
                  <Link key={_id} to={`/accounts/${_id}`} className="flex h-11 items-center justify-between gap-3 text-sm">
                    <span className="truncate font-semibold">{name}</span>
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
