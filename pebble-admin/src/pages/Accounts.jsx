import { ArrowLeftRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MonthPicker from "../components/MonthPicker.jsx";
import Statement from "../components/Statement.jsx";
import useAccountStore from "../store/accountStore.js";
import { monthName } from "../utils/dates.js";
import { accountLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";
import { sizeFor } from "../utils/sizeFor.js";
import useMonth from "../utils/useMonth.js";

/** An archived account still shows in months when it had money or entries */
const isShown = ({ isArchived, statement }) => !isArchived || Object.values(statement).some((amount) => amount !== 0);

export default function Accounts() {
  const [month, setMonth] = useMonth();
  const { accounts, loading, error, fetchAccounts } = useAccountStore();
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    fetchAccounts(month);
  }, [month, fetchAccounts]);

  const shown = accounts.filter(isShown);
  const archived = accounts.filter(({ isArchived }) => isArchived);
  const selected = shown.find(({ _id }) => _id === selectedId) ?? shown[0];
  const totalText = formatMoney(shown.reduce((total, { statement }) => total + statement.closing, 0));

  return (
    <div className="flex flex-col gap-3">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-[28px] font-extrabold tracking-tight">Accounts</h1>
        <MonthPicker month={month} onChange={setMonth} />
      </header>

      {error && <p role="alert" className="font-semibold text-warn">{error}</p>}
      {loading && <p className="py-4 text-muted">Loading...</p>}
      {!loading && !error && shown.length === 0 && <p className="py-4 text-muted">You had no accounts in {monthName(month)} yet.</p>}

      {!loading && selected && (
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex items-end justify-between gap-3 pb-2">
              <div>
                <p className="text-muted">All accounts</p>
                <p className={`${sizeFor(totalText, ["text-[42px]", "text-4xl", "text-[28px]", "text-2xl"])} leading-12 font-extrabold tracking-tighter`}>{totalText}</p>
              </div>
              <Link
                to="/add"
                state={{ type: "transfer", accountId: selected.isArchived ? undefined : selected._id }}
                className="flex h-12 shrink-0 items-center gap-2 rounded-full bg-ink px-4 font-bold text-white"
              >
                <ArrowLeftRight className="size-5" aria-hidden="true" /> Transfer
              </Link>
            </div>

            {shown.map((account) => {
              const { className, hint } = accountLook(account.type);
              const isSelected = account._id === selected._id;
              return (
                <button
                  key={account._id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(account._id)}
                  className={`flex items-center justify-between gap-3 rounded-[28px] border-2 px-4.5 py-4 text-left ${className} ${isSelected ? "border-ink" : "border-transparent"}`}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-lg leading-6 font-extrabold">{account.name}</span>
                    <span className="block truncate text-[13px]">{account.isArchived ? "Archived" : hint}</span>
                  </span>
                  <span className="shrink-0 text-xl font-extrabold tracking-tight">{formatMoney(account.statement.closing)}</span>
                </button>
              );
            })}
            <Link to="/accounts/new" className="flex h-12 items-center justify-center rounded-full bg-stone font-bold">Add another account</Link>
          </div>

          <div className="flex min-w-0 flex-col gap-3">
            <Statement account={selected} month={month} />
            {archived.length > 0 && (
              <section className="rounded-[28px] bg-white px-5 py-3">
                <h2 className="font-extrabold">Archived</h2>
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
