import { useState } from "react";
import { Navigate } from "react-router-dom";
import Button from "../components/ui/Button.jsx";
import Field from "../components/ui/Field.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import useAuthStore from "../store/authStore.js";

export default function Login() {
  const { user, login, loading } = useAuthStore();
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const result = await login(form.get("email"), form.get("password"));
    if (!result.success) setError(result.message);
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-6 pt-24 pb-6">
      <PebbleLogo className="size-20" />
      <div className="py-2">
        <h1 className="text-[44px] leading-tight font-extrabold tracking-tighter">Pebble</h1>
        <p className="text-[17px] text-muted">Small spends add up. See where yours go.</p>
      </div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Field label="Email" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        {error && <p role="alert" className="font-semibold text-warn">{error}</p>}
        <Button type="submit" disabled={loading}>{loading ? "Logging in..." : "Log in"}</Button>
      </form>
      <p className="text-center text-muted">Forgot your password? Ask the person who invited you.</p>
    </main>
  );
}
