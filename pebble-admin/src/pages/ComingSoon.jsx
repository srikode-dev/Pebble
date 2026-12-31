import Button from "../components/ui/Button.jsx";
import useAuthStore from "../store/authStore.js";

// Stands in for pages that are not built yet. Remove it once A6 and A7 are done.
export default function ComingSoon({ title }) {
  const { logout } = useAuthStore();

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[26px] font-extrabold tracking-tight">{title}</h1>
      <p className="text-muted">This page is not built yet.</p>
      {title === "Settings" && <Button look="quiet" onClick={logout}>Log out</Button>}
    </div>
  );
}
