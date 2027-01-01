import { ArrowLeftRight, Pencil } from "lucide-react";
import { Link } from "react-router-dom";
import useAccountKindStore from "../store/accountKindStore.js";
import { categoryLook, resolveAccountLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";

const TRANSFER_LOOK = { Icon: ArrowLeftRight, className: "bg-stone text-[#3c433f]" };

/** Icon, names, account kind and amount of one entry */
export function EntryDetails({ entry, accounts, categories }) {
  const { kinds } = useAccountKindStore();
  const findAccount = (id) => accounts.find((account) => (account._id || account.id) === id);
  const accountText = (id) => {
    const account = findAccount(id);
    if (!account) return "";
    const kindName = resolveAccountLook(account.type, kinds).label;
    return `${account.name} (${kindName})`;
  };

  const category = categories.find((item) => item._id === entry.categoryId);
  const categoryName = category?.name ?? ""; // empty while the categories are still loading
  const from = accountText(entry.accountId);
  const isTransfer = entry.type === "transfer";

  const { Icon, className } = isTransfer ? TRANSFER_LOOK : categoryLook(category?.icon);
  const fromName = findAccount(entry.accountId)?.name ?? "";
  const toName = findAccount(entry.toAccountId)?.name ?? "";
  const title = entry.note || (isTransfer ? `${fromName} to ${toName}` : categoryName);
  const detail = {
    expense: `${categoryName} · ${from}`,
    income: `${categoryName} · ${from}`,
    transfer: `${from} → ${accountText(entry.toAccountId)}`,
  }[entry.type];
  const amount = {
    expense: { sign: "−", color: "" },
    income: { sign: "+", color: "text-income" },
    transfer: { sign: "", color: "text-muted" },
  }[entry.type];

  return (
    <>
      <span className={`pebble flex size-11 shrink-0 items-center justify-center ${className}`}>
        <Icon className="size-[22px]" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-bold">{title}</span>
        <span className="truncate text-[12px] text-muted">{detail}</span>
      </span>
      <span className={`money-num shrink-0 font-extrabold ${amount.color}`}>
        {amount.sign}
        {formatMoney(entry.amount)}
      </span>
    </>
  );
}

/** One entry in a list. Tapping it opens the entry for editing. */
export default function EntryRow({ entry, accounts, categories }) {
  return (
    <Link
      to={`/entries/${entry._id}`}
      state={{ entry }}
      aria-label={`Edit entry ${entry.code || ""}`}
      className="-mx-2 flex min-h-14 items-center gap-2.5 rounded-2xl px-2 py-1.5 transition-colors duration-150 hover:bg-mist/70 active:bg-mist"
    >
      <EntryDetails entry={entry} accounts={accounts} categories={categories} />
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-mist/80 text-muted" aria-hidden="true">
        <Pencil className="size-3.5" />
      </span>
    </Link>
  );
}
