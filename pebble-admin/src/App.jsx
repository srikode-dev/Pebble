import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { PageSkeleton } from "./components/ui/Skeleton.jsx";
import AccountForm from "./pages/AccountForm.jsx";
import AccountKindForm from "./pages/AccountKindForm.jsx";
import Accounts from "./pages/Accounts.jsx";
import AddEntry from "./pages/AddEntry.jsx";
import Archive from "./pages/Archive.jsx";
import CategoryForm from "./pages/CategoryForm.jsx";
import Friends from "./pages/Friends.jsx";
import History from "./pages/History.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import SetPassword from "./pages/SetPassword.jsx";
import Settings from "./pages/Settings.jsx";
import Setup from "./pages/Setup.jsx";

// The chart library is large, so it is only loaded when Reports is opened
const Reports = lazy(() => import("./pages/Reports.jsx"));

const DESKTOP_TOAST_OFFSET = { bottom: "1.5rem" };
const MOBILE_TOAST_OFFSET = { bottom: "calc(5.75rem + env(safe-area-inset-bottom))" };

const guard = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

export default function App() {
  return (
    <BrowserRouter>
      {/* Above the floating dock on mobile; tucked at the bottom edge on desktop */}
      <Toaster
        position="bottom-center"
        offset={DESKTOP_TOAST_OFFSET}
        mobileOffset={MOBILE_TOAST_OFFSET}
        toastOptions={{
          classNames: {
            toast: "!rounded-2xl !border !border-ink/10 !bg-ink !text-white !shadow-xl !font-sans !font-semibold",
            actionButton: "!rounded-full !bg-amber !text-ink !font-bold",
          },
        }}
      />
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Full-screen pages without the menu */}
        <Route path="/set-password" element={guard(<SetPassword />)} />
        <Route path="/setup" element={guard(<Setup />)} />
        <Route path="/add" element={guard(<AddEntry />)} />
        <Route path="/entries/:id" element={guard(<AddEntry />)} />

        {/* Pages with the menu. Add each new page here as you build it. */}
        <Route element={guard(<Layout />)}>
          <Route index element={<Home />} />
          <Route path="/history" element={<History />} />
          <Route path="/history/archive" element={<Archive />} />
          <Route path="/accounts" element={<Accounts />} />
          <Route path="/accounts/new" element={<AccountForm />} />
          <Route path="/accounts/:id" element={<AccountForm />} />
          <Route path="/reports" element={<Suspense fallback={<PageSkeleton />}><Reports /></Suspense>} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/settings/account-kinds/new" element={<AccountKindForm />} />
          <Route path="/settings/account-kinds/:id" element={<AccountKindForm />} />
          <Route path="/settings/categories/new" element={<CategoryForm />} />
          <Route path="/settings/categories/:id" element={<CategoryForm />} />
          <Route path="/settings/friends" element={<Friends />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
