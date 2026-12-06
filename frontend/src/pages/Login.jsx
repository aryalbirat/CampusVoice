import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import AuthFrame from "../components/AuthFrame";
import { Feedback, PasswordField } from "../components/UI";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setError("");
    setLoading(true);
    try {
      const user = await login(fields.get("email").trim(), fields.get("password"));
      navigate(user.role === "citizen" ? "/my-reports" : "/dashboard");
    } catch (issue) {
      setError(errorMessage(issue, "Could not log in. Try again."));
    } finally {
      setLoading(false);
    }
  };

  return <AuthFrame title="Log in" description="Access your student or staff workspace.">
    <form className="stack" onSubmit={submit} aria-busy={loading}>
      <label className="field">Email<input name="email" className="control" type="email" autoComplete="username" required placeholder="you@example.com" /></label>
      <PasswordField id="login-password" name="password" autoComplete="current-password" required />
      <Feedback>{error}</Feedback>
      <button className="btn btn-primary" disabled={loading}>{loading ? <><span className="spinner" /> Signing in…</> : <>Log in <ArrowRight className="icon" /></>}</button>
    </form>
    <p className="auth-meta">New to CampusVoice? <Link className="text-link" to="/register">Register as a student</Link></p>
  </AuthFrame>;
}
