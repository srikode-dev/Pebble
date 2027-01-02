import { ArrowDownUp } from "lucide-react";
import useAccountKindStore from "../store/accountKindStore.js";
import { creditUsed, isCreditAccount, resolveAccountLook, toAccountOption } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";
import Select from "./ui/Select.jsx";

function AccountCard({ label, isFrom = false, accounts, value, onChange, kinds, warn = false, rawBalance }) {
  const account = accounts.find(({ _id }) => _id === value);
  const options = accounts.map((item) => toAccountOption(item, kinds));

  const look = resolveAccountLook(account?.type, kinds);
  const isCredit = isCreditAccount(account, kinds);
  const balance = rawBalance ?? account?.statement.closing ?? 0;

  let balanceText = `${formatMoney(balance)} ${isFrom ? "available" : "now"}`;
  if (isCredit) {
    balanceText =
      isFrom && account?.creditLimit != null
        ? `${formatMoney(Math.max(0, account.creditLimit + balance))} credit available`
        : `${formatMoney(creditUsed(balance))} used`;
  }

  return (
    <div
      className={`flex flex-col gap-0.5 rounded-3xl border px-5 py-3.5 text-[13px] font-semibold transition-colors ${look.className} ${
        warn ? "border-warn ring-2 ring-warn/20" : "border-ink/[0.06]"
      }`}
    >
      <span className="flex items-center justify-between gap-2 text-ink/70">
        <span>{label}</span>
        {account && <span className="truncate rounded-full bg-white/60 px-2 py-0.5 text-[11px] font-bold">{account.purpose || look.label}</span>}
      </span>
      <Select ariaLabel={`${label} account`} value={value} onChange={onChange} options={options} variant="ghost" />
      {account && (
        <span className={`money-num ${warn ? "font-extrabold text-warn" : "text-ink/80"}`}>
          {balanceText}
        </span>
      )}
    </div>
  );
}

/** The two accounts of a transfer. They can never be the same: choosing the other one swaps them. */
export default function TransferAccounts({ accounts, from, to, onChange, insufficient = false, fromBalance }) {
  const { kinds } = useAccountKindStore();
  const swap = () => onChange({ accountId: to, toAccountId: from });
  const chooseFrom = (id) => (id === to ? swap() : onChange({ accountId: id, toAccountId: to }));
  const chooseTo = (id) => (id === from ? swap() : onChange({ accountId: from, toAccountId: id }));

  if (accounts.length < 2) return <p className="py-6 text-center text-muted">You need two accounts to make a transfer.</p>;

  return (
    <div className="relative flex flex-col gap-2">
      <AccountCard
        label="From"
        isFrom
        accounts={accounts}
        value={from}
        onChange={chooseFrom}
        kinds={kinds}
        warn={insufficient}
        rawBalance={fromBalance}
      />
      <AccountCard label="To" accounts={accounts} value={to} onChange={chooseTo} kinds={kinds} />
      <button
        type="button"
        onClick={swap}
        aria-label="Swap accounts"
        className="absolute top-1/2 right-5 z-10 flex size-12 -translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-ink text-white shadow-md transition-transform duration-150 hover:scale-105 active:scale-95"
      >
        <ArrowDownUp className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
