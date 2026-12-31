import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { EntryDetails } from "../components/EntryRow.jsx";
import useAccountStore from "../store/accountStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useTransactionStore from "../store/transactionStore.js";
import { shortDate } from "../utils/dates.js";

/** Deleted entries. Nothing is ever lost: each one can be put back. */
export default function Archive() {
  const { archive, archiveError, fetchArchive, restoreTransaction } = useTransactionStore();
  const { accounts, fetchAccounts } = useAccountStore();
  const { categories, fetchCategories } = useCategoryStore();
  const [restoringId, setRestoringId] = useState(null);

  useEffect(() => {
    fetchArchive();
    fetchAccounts();
    fetchCategories();
  }, [fetchArchive, fetchAccounts, fetchCategories]);

  const handleRestore = async (id) => {
    setRestoringId(id);
    const result = await restoreTransaction(id);
    if (result.success) {
      toast.success("Entry is back");
      await fetchArchive();
    } else {
      toast.error(result.message);
    }
    setRestoringId(null);
  };

  return (
    <div className="flex flex-col gap-3 lg:max-w-2xl">
      <header className="flex items-center gap-2">
        <Link to="/history" aria-label="Back to History" className="flex size-11 items-center justify-center rounded-full bg-white">
          <ArrowLeft className="size-[22px]" aria-hidden="true" />
        </Link>
        <h1 className="text-[26px] font-extrabold tracking-tight">Deleted entries</h1>
      </header>
      <p className="text-muted">These don't count in your balances. Restore one to put it back.</p>

      {archiveError && <p role="alert" className="font-semibold text-warn">{archiveError}</p>}
      {!archive && !archiveError && <p className="text-muted">Loading...</p>}
      {archive?.length === 0 && <p className="text-muted">Nothing here. Entries you delete will appear on this page.</p>}

      {archive?.map((entry) => (
        <article key={entry._id} className="rounded-[28px] bg-white px-4 pb-2.5">
          <div className="flex h-16 items-center gap-3">
            <EntryDetails entry={entry} accounts={accounts} categories={categories} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 text-[13px] text-muted">
              {shortDate(entry.date)}
              <span className="block truncate">{entry.code}</span>
            </p>
            <button
              type="button"
              onClick={() => handleRestore(entry._id)}
              disabled={restoringId !== null}
              className="h-11 shrink-0 rounded-full bg-stone px-5 font-bold disabled:text-muted"
            >
              {restoringId === entry._id ? "Restoring..." : "Restore"}
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
