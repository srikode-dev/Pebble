import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AddEntry from "./pages/AddEntry.jsx";
import ComingSoon from "./pages/ComingSoon.jsx";
import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import SetPassword from "./pages/SetPassword.jsx";
import Setup from "./pages/Setup.jsx";

const guard = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-center" />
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
          <Route path="/history" element={<ComingSoon title="History" />} />
          <Route path="/accounts" element={<ComingSoon title="Accounts" />} />
          <Route path="/reports" element={<ComingSoon title="Reports" />} />
          <Route path="/settings" element={<ComingSoon title="Settings" />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
