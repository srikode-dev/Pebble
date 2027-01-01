import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import ForgotPasswordPanel from "../components/ForgotPasswordPanel.jsx";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import useAuthStore from "../store/authStore.js";

/** First step for a new friend. Later also used from Settings to change or recover the password. */
export default function SetPassword() {
  const { user, changePassword, logout } = useAuthStore();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showForgot, setShowForgot] = useState(params.get("forgot") === "1");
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
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5 py-10">
      <div className="surface-card flex flex-col gap-4 p-6 sm:p-8">
        <PebbleLogo className="size-13" />
        <div className="py-1">
          <h1 className="text-[30px] leading-tight font-extrabold tracking-tight">
            {isFirstTime ? `Welcome, ${user.name}` : "Account password"}
          </h1>
          <p className="pt-1 text-[16px] text-muted">
            {isFirstTime ? "Choose your own password. Only you will know it." : "Changing it logs you out on your other devices."}
          </p>
        </div>

        {showForgot && !isFirstTime ? (
          <ForgotPasswordPanel
            initialRole={user.role === "owner" ? "owner" : "friend"}
            initialEmail={user.email}
            onClose={() => setShowForgot(false)}
          />
        ) : (
          <>
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              {/* Hidden, so password managers save the new password for the right person */}
              <input type="email" name="email" autoComplete="username" value={user.email} readOnly hidden />
              <div className="flex flex-col gap-1.5">
                <Field
                  label={isFirstTime ? "Temporary password" : "Current password"}
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                />
                {!isFirstTime && (
                  <button
                    type="button"
                    onClick={() => setShowForgot(true)}
                    className="self-end py-1 text-sm font-bold text-river transition-colors hover:underline"
                  >
                    Forgot current password?
                  </button>
                )}
              </div>
              <Field label="New password, at least 8 characters" name="newPassword" type="password" autoComplete="new-password" minLength={8} required />
              <Field label="New password again" name="repeatPassword" type="password" autoComplete="new-password" required />
              {error && <p role="alert" className="rounded-2xl bg-warn/10 px-3.5 py-2.5 text-sm font-semibold text-warn">{error}</p>}
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save password"}</Button>
            </form>
            {isFirstTime ? (
              <Button look="quiet" onClick={logout}>Log out</Button>
            ) : (
              <Button look="quiet" onClick={() => navigate("/settings")}>Cancel</Button>
            )}
          </>
        )}
      </div>
    </main>
  );
}
