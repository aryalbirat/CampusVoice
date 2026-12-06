import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import Shell from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";
import { Loading } from "./components/UI";
import Home from "./pages/Home";
import Reports from "./pages/Reports";
import ReportDetail from "./pages/ReportDetail";
import Submit from "./pages/Submit";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Administration from "./pages/Administration";
import Governance from "./pages/Governance";
import MyReports from "./pages/MyReports";
import About from "./pages/About";
import NotFound from "./pages/NotFound";

const Dashboard = lazy(() => import("./pages/Dashboard"));

export default function App() {
  return <BrowserRouter>
    <AuthProvider>
      <Shell>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/reports/:id" element={<ReportDetail />} />
          <Route path="/submit" element={<ProtectedRoute roles={["citizen"]}><Submit /></ProtectedRoute>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/about" element={<About />} />
          <Route path="/my-reports" element={<ProtectedRoute roles={["citizen"]}><MyReports /></ProtectedRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute roles={["staff", "admin"]}>
            <Suspense fallback={<Loading>Loading dashboard…</Loading>}><Dashboard /></Suspense>
          </ProtectedRoute>} />
          <Route path="/administration" element={<ProtectedRoute roles={["admin"]}><Administration /></ProtectedRoute>} />
          <Route path="/administration/governance" element={<ProtectedRoute roles={["admin"]}><Governance /></ProtectedRoute>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
    </AuthProvider>
  </BrowserRouter>;
}
