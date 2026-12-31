import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import AmountField from "../components/ui/AmountField.jsx";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import KindSelect from "../components/ui/KindSelect.jsx";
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
    const fields = { name: form.name, openingBalance: toPaise(form.balance) };
    run(account ? updateAccount(account._id, fields) : createAccount({ ...fields, type: form.type, openingDate: today() }), "Saved");
  };

  const isDefault = account?._id === user.defaultAccountId;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {!account && <KindSelect value={form.type} onChange={(type) => change({ type })} />}
      <Field label="Name" value={form.name} onChange={(event) => change({ name: event.target.value })} maxLength={40} required />
      <AmountField
        label={account ? `Starting balance in ₹, on ${shortDate(account.openingDate)}` : "Balance today in ₹"}
        value={form.balance}
        onChange={(event) => change({ balance: event.target.value })}
      />
      {account && <p className="text-[13px] text-muted">Changing the starting balance also changes every balance after it.</p>}
      {error && <p role="alert" className="font-semibold text-warn">{error}</p>}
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
      {isDefault && <p className="text-[13px] text-muted">This is your default account, so it can't be archived. You can choose another one in Settings.</p>}
    </form>
  );
}

/** Adds an account at /accounts/new, and corrects or archives one at /accounts/:id */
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
      {id && error && <p role="alert" className="font-semibold text-warn">{error}</p>}
      {id && !account && !error && <p className="text-muted">{loading ? "Loading..." : "Account not found."}</p>}
      {(!id || account) && <Form key={id} account={account} />}
    </div>
  );
}
