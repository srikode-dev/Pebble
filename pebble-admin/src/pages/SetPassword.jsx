import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import useAuthStore from "../store/authStore.js";

/** First step for a new friend. Later also used from Settings to change the password. */
export default function SetPassword() {
  const { user, changePassword, logout } = useAuthStore();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const isFirstTime = user.mustChangePassword;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    if (form.get("newPassword") !== form.get("repeatPassword")) {
      setError("The new passwords don't match");
      return;
    }

    setSaving(true);
    const result = await changePassword(form.get("currentPassword"), form.get("newPassword"));
    setSaving(false);
    // ProtectedRoute sends new people on to the setup page
    if (!result.success) return setError(result.message);
    toast.success("Password saved");
    navigate(isFirstTime ? "/" : "/settings", { replace: true });
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-6 pt-16 pb-6">
      <PebbleLogo className="size-14" />
      <div className="py-2">
        <h1 className="text-[32px] leading-tight font-extrabold tracking-tight">
          {isFirstTime ? `Welcome, ${user.name}` : "Change your password"}
        </h1>
        <p className="text-[17px] text-muted">
          {isFirstTime ? "Choose your own password. Only you will know it." : "This logs you out on your other devices."}
        </p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Hidden, so password managers save the new password for the right person */}
        <input type="email" name="email" autoComplete="username" value={user.email} readOnly hidden />
        <Field
          label={isFirstTime ? "Temporary password" : "Current password"}
          name="currentPassword"
          type="password"
          autoComplete="current-password"
          required
        />
        <Field label="New password, at least 8 characters" name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
        <Field label="New password again" name="repeatPassword" type="password" autoComplete="new-password" required />
        {error && <p role="alert" className="font-semibold text-warn">{error}</p>}
        <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save password"}</Button>
      </form>
      {isFirstTime ? (
        <Button look="quiet" onClick={logout}>Log out</Button>
      ) : (
        <Button look="quiet" onClick={() => navigate(-1)}>Cancel</Button>
      )}
    </main>
  );
}
