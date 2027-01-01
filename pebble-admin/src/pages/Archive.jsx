import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EntryDetails } from "../components/EntryRow.jsx";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useTransactionStore from "../store/transactionStore.js";
import { shortDate } from "../utils/dates.js";

/** Deleted entries. Nothing is ever lost: each one can be put back. */
export default function Archive() {
  const { archive, archivePagination, archiveError, loadingMoreArchive, fetchArchive, loadMoreArchive, restoreTransaction } = useTransactionStore();
  const { accounts, fetchAccounts } = useAccountStore();
  const { fetchKinds } = useAccountKindStore();
  const { categories, fetchCategories } = useCategoryStore();
  const [restoringId, setRestoringId] = useState(null);

  useEffect(() => {
    fetchArchive();
    fetchAccounts();
    fetchCategories();
    fetchKinds();
  }, [fetchArchive, fetchAccounts, fetchCategories, fetchKinds]);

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
    <div className="flex flex-col gap-3.5 lg:max-w-2xl">
      <BackHeader title="Deleted entries" to="/settings" backName="Settings" />
      <p className="text-muted">These don't count in your balances. Restore one to put it back.</p>

      {archiveError && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{archiveError}</p>}
      {!archive && !archiveError && <SkeletonBlock className="h-32" />}
      {archive?.length === 0 && (
        <p className="surface-card p-6 text-center text-muted">Nothing here. Entries you delete will appear on this page.</p>
      )}

      {archive?.map((entry) => (
        <article key={entry._id} className="surface-card px-4.5 pb-3.5">
          <div className="flex h-16 items-center gap-3">
            <EntryDetails entry={entry} accounts={accounts} categories={categories} />
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-mist pt-2.5">
            <p className="min-w-0 text-[13px] text-muted">
              {shortDate(entry.date)}
              <span className="block truncate">{entry.code}</span>
            </p>
            <button
              type="button"
              onClick={() => handleRestore(entry._id)}
              disabled={restoringId !== null}
              className="h-11 shrink-0 rounded-full bg-mist px-5 font-bold transition-colors hover:bg-stone disabled:text-muted"
            >
              {restoringId === entry._id ? "Restoring..." : "Restore"}
            </button>
          </div>
        </article>
      ))}

      {archivePagination.hasMore && (
        <Button look="quiet" onClick={loadMoreArchive} disabled={loadingMoreArchive}>
          {loadingMoreArchive ? "Loading more..." : `Load more (${archive?.length ?? 0} of ${archivePagination.total})`}
        </Button>
      )}
    </div>
  );
}
