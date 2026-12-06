import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import AuthFrame from "../components/AuthFrame";
import { Feedback, PasswordField } from "../components/UI";
import { useAuth } from "../context/AuthContext";
import StudyFields from "../components/StudyFields";
import { readStudyFields } from "../utils/studyProfile";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const { name, email, password } = Object.fromEntries(fields);
    if (new TextEncoder().encode(password).length > 72) {
      setError("Choose a password within the 72-byte limit.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      await register(name.trim(), email.trim(), password, readStudyFields(fields));
      navigate("/my-reports");
    } catch (issue) {
      setError(errorMessage(issue, "Could not create your account. Try again."));
    } finally {
      setLoading(false);
    }
  };

  return <AuthFrame title="Create a student account" description="Register to file a grievance, view responses, or vote on public complaints.">
    <form className="stack" onSubmit={submit} aria-busy={loading}>
      <label className="field">Name<input name="name" className="control" autoComplete="name" minLength={2} maxLength={100} required /></label>
      <label className="field">Email<input name="email" className="control" type="email" autoComplete="username" required /></label>
      <PasswordField id="new-password" name="password" label="Password" hint="At least 10 characters. Maximum 72 bytes."
        minLength={10} maxLength={72} autoComplete="new-password" required />
      <details className="study-options">
        <summary>Optional study profile</summary>
        <div className="stack">
          <p className="small muted">These details appear only in your student workspace. You can edit or clear them later.</p>
          <StudyFields />
        </div>
      </details>
      <Feedback>{error}</Feedback>
      <button className="btn btn-primary" disabled={loading}>{loading ? <><span className="spinner" /> Creating account…</> : <>Create account <ArrowRight className="icon" /></>}</button>
    </form>
    <p className="auth-meta">Already registered? <Link className="text-link" to="/login">Log in</Link></p>
  </AuthFrame>;
}
