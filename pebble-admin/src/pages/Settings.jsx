import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import Select from "../components/ui/Select.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useFriendStore from "../store/friendStore.js";
import { accountLook, categoryLook, resolveAccountLook } from "../utils/looks.js";
import { formatMoney, toPaise, toRupeeText } from "../utils/money.js";

const limitText = ({ type, monthlyLimit }) => {
  if (type === "income") return "";
  return monthlyLimit ? formatMoney(monthlyLimit) : "No limit";
};

function CategoryList({ title, categories, children }) {
  return (
    <section className="surface-card px-4.5 py-3">
      <div className="flex min-h-11 items-center justify-between gap-3 pb-1">
        <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
        {children}
      </div>
      <div className="divide-y divide-mist">
        {categories.map((category) => {
          const { Icon, className } = categoryLook(category.icon);
          return (
            <Link
              key={category._id}
              to={`/settings/categories/${category._id}`}
              className="-mx-2 flex h-14 items-center gap-3 rounded-2xl px-2 transition-colors hover:bg-mist/70"
            >
              <span className={`pebble flex size-10 shrink-0 items-center justify-center ${className}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1 truncate font-bold">{category.name}</span>
              <span className="money-num text-sm text-muted">{limitText(category)}</span>
              <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function AccountKindList({ kinds }) {
  const active = kinds.filter(({ isArchived }) => !isArchived);
  const archived = kinds.filter(({ isArchived }) => isArchived);

  return (
    <section className="surface-card px-4.5 py-3">
      <div className="flex min-h-11 items-center justify-between gap-3 pb-1">
        <h2 className="text-lg font-extrabold tracking-tight">Account kinds</h2>
        <Link to="/settings/account-kinds/new" className="flex h-10 items-center rounded-full bg-mist px-3.5 text-sm font-bold text-river transition-colors hover:bg-stone/70">
          Add kind
        </Link>
      </div>
      <div className="divide-y divide-mist">
        {[...active, ...archived].map((kind) => {
          const { Icon, className } = accountLook(kind.icon);
          return (
            <Link
              key={kind._id}
              to={`/settings/account-kinds/${kind._id}`}
              className="-mx-2 flex h-14 items-center gap-3 rounded-2xl px-2 transition-colors hover:bg-mist/70"
            >
              <span className={`pebble flex size-10 shrink-0 items-center justify-center ${className}`}>
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{kind.name}</span>
                {kind.hint && <span className="block truncate text-xs text-muted">{kind.hint}</span>}
              </span>
              {kind.isArchived && <span className="text-xs font-semibold text-muted">Archived</span>}
              <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden="true" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function SettingLink({ to, label, value }) {
  return (
    <Link to={to} className="-mx-2 flex h-14 items-center justify-between gap-3 rounded-2xl px-2 transition-colors hover:bg-mist/70">
      <span className="font-bold">{label}</span>
      <span className="flex items-center gap-2 text-sm text-muted">
        {value} <ChevronRight className="size-5 text-ink" aria-hidden="true" />
      </span>
    </Link>
  );
}

function DefaultAccount({ kinds }) {
  const { user, setDefaultAccount } = useAuthStore();
  const { accounts, fetchAccounts } = useAccountStore();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const activeAccounts = accounts.filter(({ isArchived }) => !isArchived);
  const options = activeAccounts.map(({ _id, name, type, purpose }) => {
    const { Icon, className, label } = resolveAccountLook(type, kinds);
    return { value: _id, label: `${name} (${label})`, hint: purpose || label, Icon, iconClass: className };
  });

  const handleChange = async (accountId) => {
    if (accountId === user.defaultAccountId) return;
    setSaving(true);
    const result = await setDefaultAccount(accountId);
    setSaving(false);
    if (result.success) toast.success("Default account changed");
    else toast.error(result.message);
  };

  return (
    <div className="flex min-h-14 items-center justify-between gap-3 py-1">
      <span className="font-bold">
        Default account
        <span className="block text-[13px] font-medium text-muted">For daily spending</span>
      </span>
      {options.length > 0 && (
        <Select
          ariaLabel="Default account"
          value={user.defaultAccountId}
          onChange={handleChange}
          options={options}
          variant="compact"
          align="right"
          disabled={saving}
          className="max-w-[55%] shrink-0"
        />
      )}
    </div>
  );
}

function DailyBudget() {
  const { user, updateProfile } = useAuthStore();
  const [text, setText] = useState(toRupeeText(user.dailyBudget ?? 10000));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const paise = toPaise(text);
    if (paise <= 0) return toast.error("Enter a daily budget above ₹0");
    setSaving(true);
    const result = await updateProfile({ dailyBudget: paise });
    setSaving(false);
    if (result.success) toast.success("Daily budget updated");
    else toast.error(result.message);
  };

  return (
    <form onSubmit={handleSubmit} className="flex min-h-14 items-center justify-between gap-3 py-1.5">
      <label htmlFor="daily-budget-input" className="font-bold">
        Daily budget
        <span className="block text-[13px] font-medium text-muted">Home alert limit in ₹</span>
      </label>
      <span className="flex items-center gap-2">
        <input
          id="daily-budget-input"
          inputMode="decimal"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="money-num h-10 w-24 rounded-full border border-ink/[0.08] bg-mist px-3 text-right text-sm font-bold focus:border-river focus:bg-white focus:outline-none"
        />
        <button
          type="submit"
          disabled={saving}
          className="h-10 rounded-full bg-river px-3.5 text-sm font-bold text-white transition-all hover:brightness-110 disabled:bg-stone disabled:text-muted"
        >
          {saving ? "..." : "Save"}
        </button>
      </span>
    </form>
  );
}

const peopleText = (friends) => (friends ? `${friends.length} ${friends.length === 1 ? "person" : "people"}` : "");

export default function Settings() {
  const { user, logout } = useAuthStore();
  const { categories, error, fetchCategories } = useCategoryStore();
  const { kinds, fetchKinds } = useAccountKindStore();
  const { friends, fetchFriends } = useFriendStore();
  const isOwner = user.role === "owner";

  useEffect(() => {
    fetchCategories();
    fetchKinds();
    if (isOwner) fetchFriends();
  }, [fetchCategories, fetchKinds, fetchFriends, isOwner]);

  const active = categories.filter(({ isArchived }) => !isArchived);
  const archived = categories.filter(({ isArchived }) => isArchived);

  return (
    <div className="flex flex-col gap-3.5">
      <BackHeader title="Settings" to="/" backName="Home" />

      <div className="grid items-start gap-3.5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3.5">
          <section className="surface-card flex items-center gap-3.5 p-4.5">
            <span className="pebble flex h-12 w-13 shrink-0 items-center justify-center bg-river text-lg font-extrabold text-white shadow-sm" aria-hidden="true">
              {user.name[0].toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg leading-6 font-extrabold">{user.name}</p>
              <p className="truncate text-[13px] text-muted">{isOwner ? "Owner" : user.email}</p>
            </div>
          </section>

          {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
          <CategoryList title="Monthly limits" categories={active.filter(({ type }) => type === "expense")}>
            <Link to="/settings/categories/new" className="flex h-10 items-center rounded-full bg-mist px-3.5 text-sm font-bold text-river transition-colors hover:bg-stone/70">
              Add category
            </Link>
          </CategoryList>
          <CategoryList title="Income" categories={active.filter(({ type }) => type === "income")} />
          {archived.length > 0 && <CategoryList title="Archived categories" categories={archived} />}
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <AccountKindList kinds={kinds} />

          <section className="surface-card divide-y divide-mist px-4.5 py-1.5">
            <DefaultAccount kinds={kinds} />
            <DailyBudget />
            {isOwner && <SettingLink to="/settings/friends" label="Friends" value={peopleText(friends)} />}
            <SettingLink to="/set-password" label="Change password" />
            <SettingLink to="/set-password?forgot=1" label="Forgot password" />
            <SettingLink to="/history/archive" label="Deleted entries" />
          </section>
          <Button look="quiet" onClick={logout}>Log out</Button>
        </div>
      </div>
    </div>
  );
}
