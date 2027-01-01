import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import FriendCard from "../components/FriendCard.jsx";
import ShareLogin from "../components/ShareLogin.jsx";
import TemporaryPasswordField from "../components/TemporaryPasswordField.jsx";
import BackHeader from "../components/ui/BackHeader.jsx";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import { SkeletonBlock } from "../components/ui/Skeleton.jsx";
import useAuthStore from "../store/authStore.js";
import useFriendStore from "../store/friendStore.js";

const EMPTY = { name: "", email: "", temporaryPassword: "" };

function AddFriend({ onAdded }) {
  const { addFriend } = useFriendStore();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const change = (changes) => setForm((current) => ({ ...current, ...changes }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSaving(true);
    const result = await addFriend(form);
    setSaving(false);
    if (!result.success) return setError(result.message === "This already exists" ? "Someone with this email is already added" : result.message);
    onAdded(form);
    setForm(EMPTY);
  };

  return (
    <form onSubmit={handleSubmit} className="surface-card flex flex-col gap-3.5 p-5">
      <h2 className="text-lg font-extrabold tracking-tight">Add a friend</h2>
      <Field label="Name" value={form.name} onChange={(event) => change({ name: event.target.value })} maxLength={40} autoComplete="off" required />
      <Field label="Email" type="email" value={form.email} onChange={(event) => change({ email: event.target.value })} autoComplete="off" required />
      <TemporaryPasswordField value={form.temporaryPassword} onChange={(temporaryPassword) => change({ temporaryPassword })} />
      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-3.5 py-2.5 text-sm font-semibold text-warn">{error}</p>}
      <Button type="submit" disabled={saving}>{saving ? "Adding..." : "Add friend"}</Button>
      <p className="text-[13px] text-muted">They choose their own password at first login.</p>
    </form>
  );
}

/** Only for the owner. The API refuses everyone else too. */
export default function Friends() {
  const { user } = useAuthStore();
  const { friends, error, fetchFriends } = useFriendStore();
  const [login, setLogin] = useState(null); // the login to pass on, kept only on this page
  const isOwner = user.role === "owner";

  useEffect(() => {
    if (isOwner) fetchFriends();
  }, [isOwner, fetchFriends]);

  if (!isOwner) return <Navigate to="/settings" replace />;

  const showLogin = (newLogin) => {
    setLogin(newLogin);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="flex flex-col gap-3.5 lg:max-w-md">
      <BackHeader title="Friends" to="/settings" backName="Settings" />
      <p className="text-muted">You manage their logins. The app never shows you their money.</p>

      {login && <ShareLogin login={login} onDone={() => setLogin(null)} />}
      {error && <p role="alert" className="rounded-2xl bg-warn/10 px-4 py-3 font-semibold text-warn">{error}</p>}
      {!friends && !error && <SkeletonBlock className="h-24" />}
      {friends?.map((friend) => <FriendCard key={friend.id} friend={friend} onReset={showLogin} />)}
      <AddFriend onAdded={showLogin} />
      <p className="px-1 text-[13px] text-muted">
        Tell your friends before they start: whoever controls the Pebble database can technically open the data stored in it.
      </p>
    </div>
  );
}
