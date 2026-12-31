import { ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import useAccountStore from "../store/accountStore.js";
import useAuthStore from "../store/authStore.js";
import useCategoryStore from "../store/categoryStore.js";
import useFriendStore from "../store/friendStore.js";
import { categoryLook } from "../utils/looks.js";
import { formatMoney } from "../utils/money.js";

const limitText = ({ type, monthlyLimit }) => {
  if (type === "income") return "";
  return monthlyLimit ? formatMoney(monthlyLimit) : "No limit";
};

function CategoryList({ title, categories, children }) {
  return (
    <section className="rounded-[28px] bg-white px-4.5 py-3">
      <div className="flex min-h-11 items-center justify-between gap-3">
        <h2 className="text-lg font-extrabold tracking-tight">{title}</h2>
        {children}
      </div>
      {categories.map((category) => {
        const { Icon, className } = categoryLook(category.icon);
        return (
          <Link key={category._id} to={`/settings/categories/${category._id}`} className="flex h-14 items-center gap-3">
            <span className={`pebble flex size-10 shrink-0 items-center justify-center ${className}`}>
              <Icon className="size-5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1 truncate font-bold">{category.name}</span>
            <span className="text-muted">{limitText(category)}</span>
            <ChevronRight className="size-5 shrink-0" aria-hidden="true" />
          </Link>
        );
      })}
    </section>
  );
}

function SettingLink({ to, label, value }) {
  return (
    <Link to={to} className="flex h-14 items-center justify-between gap-3">
      <span className="font-bold">{label}</span>
      <span className="flex items-center gap-2 text-muted">{value} <ChevronRight className="size-5 text-ink" aria-hidden="true" /></span>
    </Link>
  );
}

function DefaultAccount() {
  const { user, setDefaultAccount } = useAuthStore();
  const { accounts, fetchAccounts } = useAccountStore();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchAccounts();
  }, [fetchAccounts]);

  const handleChange = async (event) => {
    setSaving(true);
    const result = await setDefaultAccount(event.target.value);
    setSaving(false);
    if (result.success) toast.success("Default account changed");
    else toast.error(result.message);
  };

  return (
    <label className="flex min-h-14 items-center justify-between gap-3">
      <span className="font-bold">
        Default account
        <span className="block text-[13px] font-medium text-muted">For daily spending</span>
      </span>
      <select value={user.defaultAccountId} onChange={handleChange} disabled={saving} className="h-11 max-w-[55%] shrink-0 truncate rounded-full bg-mist px-3 font-bold">
        {accounts.filter(({ isArchived }) => !isArchived).map(({ _id, name }) => (
          <option key={_id} value={_id}>{name}</option>
        ))}
      </select>
    </label>
  );
}

const peopleText = (friends) => (friends ? `${friends.length} ${friends.length === 1 ? "person" : "people"}` : "");

export default function Settings() {
  const { user, logout } = useAuthStore();
  const { categories, error, fetchCategories } = useCategoryStore();
  const { friends, fetchFriends } = useFriendStore();
  const isOwner = user.role === "owner";

  useEffect(() => {
    fetchCategories();
    if (isOwner) fetchFriends();
  }, [fetchCategories, fetchFriends, isOwner]);

  const active = categories.filter(({ isArchived }) => !isArchived);
  const archived = categories.filter(({ isArchived }) => isArchived);

  return (
    <div className="flex flex-col gap-3.5">
      <BackHeader title="Settings" to="/" backName="Home" />

      <div className="grid items-start gap-3.5 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3.5">
          <section className="flex items-center gap-3.5 rounded-[28px] bg-white p-4.5">
            <span className="pebble flex h-12 w-13 shrink-0 items-center justify-center bg-river text-lg font-extrabold text-white" aria-hidden="true">{user.name[0].toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-lg leading-6 font-extrabold">{user.name}</p>
              <p className="truncate text-[13px] text-muted">{isOwner ? "Owner" : user.email}</p>
            </div>
          </section>

          {error && <p role="alert" className="font-semibold text-warn">{error}</p>}
          <CategoryList title="Monthly limits" categories={active.filter(({ type }) => type === "expense")}>
            <Link to="/settings/categories/new" className="flex h-11 items-center font-bold text-river">Add category</Link>
          </CategoryList>
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <CategoryList title="Income" categories={active.filter(({ type }) => type === "income")} />
          {archived.length > 0 && <CategoryList title="Archived" categories={archived} />}

          <section className="rounded-[28px] bg-white px-4.5 py-1.5">
            <DefaultAccount />
            {isOwner && <SettingLink to="/settings/friends" label="Friends" value={peopleText(friends)} />}
            <SettingLink to="/set-password" label="Change password" />
          </section>
          <Button look="quiet" onClick={logout}>Log out</Button>
        </div>
      </div>
    </div>
  );
}
