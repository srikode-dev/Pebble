import { ChevronDown, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import InstallAppCard from "../components/InstallAppCard.jsx";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import Select from "../components/ui/Select.jsx";
import useAccountKindStore from "../store/accountKindStore.js";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useFriendStore from "../store/friendStore.js";
import useInstallStore from "../store/installStore.js";
import useReminderStore, { isPushSupported } from "../store/reminderStore.js";
import { accountLook, categoryLook, isCreditAccount, toAccountOption } from "../utils/looks.js";
import { formatMoney, toPaise, toRupeeText } from "../utils/money.js";

const limitText = ({ type, monthlyLimit }) => {
  if (type === "income") return "";
  return monthlyLimit ? formatMoney(monthlyLimit) : "No limit";
};

const previewNames = (items) => {
  if (items.length === 0) return "None yet";
  const head = items.slice(0, 3).map((item) => item.name).join(", ");
  return items.length > 3 ? `${head} +${items.length - 3}` : head;
};

/** Accordion card: starts collapsed on mobile to keep Settings compact, expanded on desktop */
function MasterCard({ title, count, preview, actionTo, actionLabel, children }) {
  const [open, setOpen] = useState(() => (typeof window !== "undefined" ? window.innerWidth >= 1024 : true));

  return (
    <section className="surface-card px-4 py-2.5 sm:px-4.5">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen((current) => !current)}
          className="flex min-w-0 flex-1 items-center gap-2.5 py-1 text-left"
        >
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="truncate text-base font-extrabold tracking-tight sm:text-lg">{title}</span>
              <span className="money-num rounded-full bg-mist px-2 py-0.5 text-xs font-bold text-muted">{count}</span>
            </span>
            {!open && <span className="block truncate text-xs text-muted">{preview}</span>}
          </span>
          <ChevronDown
            className={`size-4 shrink-0 text-muted transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>
        {actionTo && (
          <Link
            to={actionTo}
            className="flex h-9 shrink-0 items-center rounded-full bg-mist px-3 text-xs font-bold text-river transition-colors hover:bg-stone/70 sm:text-sm"
          >
            {actionLabel}
          </Link>
        )}
      </div>
      {open && <div className="divide-y divide-mist border-t border-mist pt-1">{children}</div>}
    </section>
  );
}

function CategoryList({ title, categories, actionTo, actionLabel }) {
  return (
    <MasterCard title={title} count={categories.length} preview={previewNames(categories)} actionTo={actionTo} actionLabel={actionLabel}>
      {categories.map((category) => {
        const { Icon, className } = categoryLook(category.icon);
        return (
          <Link
            key={category._id}
            to={`/settings/categories/${category._id}`}
            className="-mx-2 flex h-13 items-center gap-3 rounded-2xl px-2 transition-colors hover:bg-mist/70"
          >
            <span className={`pebble flex size-9 shrink-0 items-center justify-center ${className}`}>
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-bold sm:text-base">{category.name}</span>
            <span className="money-num text-xs text-muted sm:text-sm">{limitText(category)}</span>
            <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
          </Link>
        );
      })}
    </MasterCard>
  );
}

function AccountKindList({ kinds }) {
  const active = kinds.filter(({ isArchived }) => !isArchived);
  const archived = kinds.filter(({ isArchived }) => isArchived);
  const all = [...active, ...archived];

  return (
    <MasterCard title="Account kinds" count={active.length} preview={previewNames(active)} actionTo="/settings/account-kinds/new" actionLabel="Add kind">
      {all.map((kind) => {
        const { Icon, className } = accountLook(kind.icon);
        return (
          <Link
            key={kind._id}
            to={`/settings/account-kinds/${kind._id}`}
            className="-mx-2 flex h-13 items-center gap-3 rounded-2xl px-2 transition-colors hover:bg-mist/70"
          >
            <span className={`pebble flex size-9 shrink-0 items-center justify-center ${className}`}>
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold sm:text-base">{kind.name}</span>
              {kind.hint && <span className="block truncate text-xs text-muted">{kind.hint}</span>}
            </span>
            {kind.isArchived && <span className="text-xs font-semibold text-muted">Archived</span>}
            <ChevronRight className="size-4 shrink-0 text-muted" aria-hidden="true" />
          </Link>
        );
      })}
    </MasterCard>
  );
}

function SettingLink({ to, label, value }) {
  return (
    <Link to={to} className="-mx-2 flex h-13 items-center justify-between gap-3 rounded-2xl px-2 transition-colors hover:bg-mist/70">
      <span className="text-sm font-bold sm:text-base">{label}</span>
      <span className="flex items-center gap-2 text-xs text-muted sm:text-sm">
        {value} <ChevronRight className="size-4 text-ink" aria-hidden="true" />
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
  const nonCreditAccounts = activeAccounts.filter((account) => !isCreditAccount(account, kinds));
  const defaultChoices = nonCreditAccounts.length > 0 ? nonCreditAccounts : activeAccounts;
  const options = defaultChoices.map((account) => toAccountOption(account, kinds));

  const handleChange = async (accountId) => {
    if (accountId === user.defaultAccountId) return;
    setSaving(true);
    const result = await setDefaultAccount(accountId);
    setSaving(false);
    if (result.success) toast.success("Default account changed");
    else toast.error(result.message);
  };

  return (
    <div className="flex min-h-13 items-center justify-between gap-3 py-1">
      <span className="text-sm font-bold sm:text-base">
        Default account
        <span className="block text-xs font-medium text-muted">For daily spending</span>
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
          className="max-w-[56%] shrink-0"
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
    <form onSubmit={handleSubmit} className="flex min-h-13 items-center justify-between gap-3 py-1.5">
      <label htmlFor="daily-budget-input" className="text-sm font-bold sm:text-base">
        Daily budget
        <span className="block text-xs font-medium text-muted">Home alert limit in ₹</span>
      </label>
      <span className="flex items-center gap-1.5">
        <input
          id="daily-budget-input"
          inputMode="decimal"
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="money-num h-9.5 w-20 rounded-full border border-ink/[0.08] bg-mist px-3 text-right text-sm font-bold focus:border-river focus:bg-white focus:outline-none sm:w-24"
        />
        <button
          type="submit"
          disabled={saving}
          className="h-9.5 rounded-full bg-river px-3.5 text-xs font-bold text-white transition-all hover:brightness-110 disabled:bg-stone disabled:text-muted sm:text-sm"
        >
          {saving ? "..." : "Save"}
        </button>
      </span>
    </form>
  );
}

function DailyReminder() {
  const { user } = useAuthStore();
  const { isIos, isInstalled } = useInstallStore();
  const { saving, testing, enableReminder, disableReminder, sendTestReminder } = useReminderStore();
  const enabled = Boolean(user.reminderEnabled);
  const needsIosInstall = isIos && !isInstalled;
  const supported = isPushSupported();

  const toggle = async () => {
    const result = enabled ? await disableReminder() : await enableReminder();
    if (result.success) toast.success(enabled ? "9 PM reminder turned off" : "9 PM reminder enabled");
    else toast.error(result.message);
  };

  const test = async () => {
    const result = await sendTestReminder();
    if (result.success) toast.success("Test notification sent");
    else toast.error(result.message);
  };

  const hint = needsIosInstall
    ? "Install to Home Screen first on iPhone"
    : !supported
      ? "Not supported in this browser"
      : "Smart 9 PM nudge if nothing logged";

  return (
    <div className="flex min-h-13 items-center justify-between gap-3 py-1.5">
      <span className="min-w-0 text-sm font-bold sm:text-base">
        9 PM reminder
        <span className="block truncate text-xs font-medium text-muted">{hint}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        {enabled && supported && (
          <button
            type="button"
            disabled={testing || saving}
            onClick={test}
            className="h-9 rounded-full bg-mist px-3 text-xs font-bold text-river transition-colors hover:bg-stone/70 disabled:opacity-50"
          >
            {testing ? "..." : "Test"}
          </button>
        )}
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          disabled={saving || needsIosInstall || !supported}
          onClick={toggle}
          className={`h-9 rounded-full px-3.5 text-xs font-bold transition-all disabled:opacity-50 sm:text-sm ${
            enabled ? "bg-river text-white" : "bg-mist text-ink hover:bg-stone/70"
          }`}
        >
          {saving ? "..." : enabled ? "On" : "Off"}
        </button>
      </span>
    </div>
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
    <div className="flex flex-col gap-3">
      <BackHeader title="Settings" to="/" backName="Home" />

      <div className="grid items-start gap-3 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <section className="surface-card flex items-center gap-3.5 p-4">
            <span className="pebble flex h-11 w-12 shrink-0 items-center justify-center bg-river text-base font-extrabold text-white shadow-sm" aria-hidden="true">
              {user.name[0].toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-base leading-5 font-extrabold sm:text-lg">{user.name}</p>
              <p className="truncate text-xs text-muted sm:text-[13px]">{isOwner ? "Owner" : user.email}</p>
            </div>
          </section>

          <section className="surface-card divide-y divide-mist px-4 py-1 sm:px-4.5">
            <DefaultAccount kinds={kinds} />
            <DailyBudget />
            <DailyReminder />
            {isOwner && <SettingLink to="/settings/friends" label="Friends" value={peopleText(friends)} />}
            <SettingLink to="/set-password" label="Change password" />
            <SettingLink to="/set-password?forgot=1" label="Forgot password" />
            <SettingLink to="/history/archive" label="Deleted entries" />
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
          <CategoryList
            title="Monthly limits"
            categories={active.filter(({ type }) => type === "expense")}
            actionTo="/settings/categories/new"
            actionLabel="Add"
          />
          <CategoryList title="Income" categories={active.filter(({ type }) => type === "income")} />
          <AccountKindList kinds={kinds} />
          {archived.length > 0 && <CategoryList title="Archived categories" categories={archived} />}
          <InstallAppCard />
          <Button look="quiet" onClick={logout}>Log out</Button>
        </div>
      </div>
    </div>
  );
}
