import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import ForgotPasswordPanel from "../components/ForgotPasswordPanel.jsx";
import InstallAppCard from "../components/InstallAppCard.jsx";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import useAuthStore from "../store/authStore.js";

export default function Login() {
  const { user, login, loading } = useAuthStore();
  const [params] = useSearchParams();
  const [error, setError] = useState("");
  const [email, setEmail] = useState(params.get("email") || "");
  const [showForgot, setShowForgot] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const result = await login(form.get("email"), form.get("password"));
    if (!result.success) setError(result.message);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-5 px-5 py-10">
      <div className="surface-card flex flex-col gap-4 p-6 sm:p-8">
        <PebbleLogo className="size-16" />
        <div className="py-1">
          <h1 className="text-[40px] leading-tight font-extrabold tracking-tighter">Pebble</h1>
          <p className="text-[16px] text-muted">Small spends add up. See where yours go.</p>
        </div>

        {showForgot ? (
          <ForgotPasswordPanel initialEmail={email} onClose={() => setShowForgot(false)} />
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <Field
              label="Email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
            <div className="flex flex-col gap-1.5">
              <Field label="Password" name="password" type="password" autoComplete="current-password" required />
              <button
                type="button"
                onClick={() => setShowForgot(true)}
                className="self-end py-1 text-sm font-bold text-river transition-colors hover:underline"
              >
                Forgot password?
              </button>
            </div>
            {error && <p role="alert" className="rounded-2xl bg-warn/10 px-3.5 py-2.5 text-sm font-semibold text-warn">{error}</p>}
            <Button type="submit" disabled={loading}>{loading ? "Logging in..." : "Log in"}</Button>
          </form>
        )}
      </div>
      <InstallAppCard compact />
    </main>
  );
}
