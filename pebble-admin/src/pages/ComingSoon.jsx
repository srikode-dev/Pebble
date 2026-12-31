import Button from "../components/ui/Button.jsx";
import PebbleLogo from "../components/ui/PebbleLogo.jsx";
import useAuthStore from "../store/authStore.js";

// Stands in for Setup and Home. Phase A3 replaces it, then this file can go.
export default function ComingSoon() {
  const { user, logout } = useAuthStore();

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-6 pt-24 pb-6">
      <PebbleLogo className="size-20" />
      <h1 className="text-[32px] leading-tight font-extrabold tracking-tight">Hello, {user.name}</h1>
      <p className="text-[17px] text-muted">You are logged in. Your accounts come here next.</p>
      <Button look="quiet" onClick={logout}>Log out</Button>
    </main>
  );
}
