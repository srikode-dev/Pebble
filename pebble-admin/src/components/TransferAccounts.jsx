import { ArrowDownUp } from "lucide-react";
import { accountLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";

function AccountCard({ label, balanceWord, accounts, value, onChange }) {
  const account = accounts.find(({ _id }) => _id === value);

  return (
    <label className={`flex flex-col rounded-3xl px-5 py-3 text-[13px] font-semibold ${accountLook(account?.type).className}`}>
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className="-ml-1 h-9 w-[calc(100%-3.5rem)] truncate bg-transparent text-xl font-extrabold">
        {accounts.map(({ _id, name }) => (
          <option key={_id} value={_id}>{name}</option>
        ))}
      </select>
      {account && <span>{formatMoney(account.statement.closing)} {balanceWord}</span>}
    </label>
  );
}

/** The two accounts of a transfer. They can never be the same: choosing the other one swaps them. */
export default function TransferAccounts({ accounts, from, to, onChange }) {
  const swap = () => onChange({ accountId: to, toAccountId: from });
  const chooseFrom = (id) => (id === to ? swap() : onChange({ accountId: id, toAccountId: to }));
  const chooseTo = (id) => (id === from ? swap() : onChange({ accountId: from, toAccountId: id }));

  if (accounts.length < 2) return <p className="py-6 text-center text-muted">You need two accounts to make a transfer.</p>;

  return (
    <div className="relative flex flex-col gap-2">
      <AccountCard label="From" balanceWord="available" accounts={accounts} value={from} onChange={chooseFrom} />
      <AccountCard label="To" balanceWord="now" accounts={accounts} value={to} onChange={chooseTo} />
      <button
        type="button"
        onClick={swap}
        aria-label="Swap accounts"
        className="absolute top-1/2 right-5 flex size-12 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-ink text-white"
      >
        <ArrowDownUp className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
