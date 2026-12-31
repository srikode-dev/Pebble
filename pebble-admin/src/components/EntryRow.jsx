import { ArrowLeftRight } from "lucide-react";
import { Link } from "react-router-dom";
import { categoryLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";

const TRANSFER_LOOK = { Icon: ArrowLeftRight, className: "bg-stone text-[#3c433f]" };

/** One entry in a list. Tapping it opens the entry for editing. */
export default function EntryRow({ entry, accounts, categories }) {
  const accountName = (id) => accounts.find((account) => (account._id || account.id) === id)?.name ?? "";
  const category = categories.find((item) => item._id === entry.categoryId);
  const categoryName = category?.name ?? ""; // empty while the categories are still loading
  const from = accountName(entry.accountId);
  const isTransfer = entry.type === "transfer";

  const { Icon, className } = isTransfer ? TRANSFER_LOOK : categoryLook(category?.icon);
  const title = entry.note || (isTransfer ? `${from} to ${accountName(entry.toAccountId)}` : categoryName);
  const detail = {
    expense: `${categoryName}, from ${from}`,
    income: `${categoryName}, into ${from}`,
    transfer: "Transfer",
  }[entry.type];
  const amount = {
    expense: { sign: "−", color: "" },
    income: { sign: "+", color: "text-income" },
    transfer: { sign: "", color: "text-muted" },
  }[entry.type];

  return (
    <Link to={`/entries/${entry._id}`} state={{ entry }} className="flex h-16 items-center gap-3">
      <span className={`pebble flex size-11 shrink-0 items-center justify-center ${className}`}>
        <Icon className="size-[22px]" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-bold">{title}</span>
        <span className="truncate text-[13px] text-muted">{detail}</span>
      </span>
      <span className={`font-extrabold ${amount.color}`}>{amount.sign}{formatMoney(entry.amount)}</span>
    </Link>
  );
}
