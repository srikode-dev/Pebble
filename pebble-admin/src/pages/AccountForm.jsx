import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import AmountField from "../components/ui/AmountField.jsx";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import KindSelect from "../components/ui/KindSelect.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import { shortDate, today } from "../utils/dates.js";
import { toPaise, toRupeeText } from "../utils/money.js";

function Form({ account }) {
  const { user } = useAuthStore();
  const { createAccount, updateAccount } = useAccountStore();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    type: account?.type ?? "daily",
    name: account?.name ?? "",
    purpose: account?.purpose ?? "",
    balance: account ? toRupeeText(account.openingBalance) : "",
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const change = (changes) => setForm((current) => ({ ...current, ...changes }));

  const run = async (request, message) => {
    setError("");
    setSaving(true);
    const result = await request;
    setSaving(false);
    if (!result.success) return setError(result.message);
    toast.success(message);
    navigate("/accounts");
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    const fields = {
      name: form.name,
      type: form.type,
      purpose: form.purpose,
      openingBalance: toPaise(form.balance),
    };
    run(account ? updateAccount(account._id, fields) : createAccount({ ...fields, openingDate: today() }), "Saved");
  };

  const isDefault = account?._id === user.defaultAccountId;

  return (
    <form onSubmit={handleSubmit} className="surface-card flex flex-col gap-4 p-5">
      <KindSelect value={form.type} onChange={(type) => change({ type })} disabled={saving} />
      <Field
        label="Account name"
        placeholder="e.g. Bank of India, AXIS, Slice, HDFC"
        value={form.name}
        onChange={(event) => change({ name: event.target.value })}
        maxLength={40}
        required
      />
      <Field
        label="What is this account for? (optional)"
        placeholder="e.g. Daily returns until rent, Rent & bills"
        value={form.purpose}
        onChange={(event) => change({ purpose: event.target.value })}
        maxLength={40}
      />
      <AmountField
        label={account ? `Starting balance in ₹, on ${shortDate(account.openingDate)}` : "Balance today in ₹"}
        value={form.balance}
        onChange={(event) => change({ balance: event.target.value })}
      />
      {account && <p className="text-[13px] text-muted">Changing the starting balance also changes every balance after it.</p>}
      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-3.5 py-2.5 text-sm font-semibold text-warn">{error}</p>}
      <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save"}</Button>

      {account && !isDefault && (
        <>
          <Button
            type="button"
            look="quiet"
            disabled={saving}
            onClick={() => run(updateAccount(account._id, { isArchived: !account.isArchived }), account.isArchived ? "Account is open again" : "Account archived")}
          >
            {account.isArchived ? "Open again" : "Archive account"}
          </Button>
          {!account.isArchived && <p className="text-[13px] text-muted">Archiving hides an empty account. Its entries stay, and you can open it again.</p>}
        </>
      )}
      {isDefault && <p className="text-[13px] text-muted">This is your default account for daily spending, so it can't be archived. You can choose another one in Settings.</p>}
    </form>
  );
}

/** Adds an account at /accounts/new, and updates or archives one at /accounts/:id */
export default function AccountForm() {
  const { id } = useParams();
  const { accounts, loading, error, fetchAccounts } = useAccountStore();
  const account = accounts.find(({ _id }) => _id === id);

  useEffect(() => {
    if (id) fetchAccounts();
  }, [id, fetchAccounts]);

  return (
    <div className="flex flex-col gap-4 lg:max-w-md">
      <BackHeader title={id ? "Edit account" : "New account"} to="/accounts" backName="Accounts" />
      {id && error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {id && !account && !error && (loading ? <SkeletonBlock className="h-64" /> : <p className="text-muted">Account not found.</p>)}
      {(!id || account) && <Form key={id} account={account} />}
    </div>
  );
}
