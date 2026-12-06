import { useState } from "react";
import { GraduationCap } from "lucide-react";
import { errorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { clearTabProfile, readStudyFields, readTabProfile } from "../utils/studyProfile";
import StudyFields from "./StudyFields";
import { Feedback } from "./UI";

export default function StudyProfile() {
  const { user, updateStudyProfile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState({});
  const tabProfile = user.study_profile ? null : readTabProfile(user.id);

  const save = async (event) => {
    event.preventDefault();
    const fields = readStudyFields(new FormData(event.currentTarget));
    setBusy(true);
    setFeedback({});
    try {
      await updateStudyProfile(fields);
      clearTabProfile(user.id);
      setFeedback({ success: "Study profile saved." });
    } catch (issue) {
      setFeedback({ error: errorMessage(issue, "Could not save your study profile.") });
    } finally {
      setBusy(false);
    }
  };

  return <section className="panel panel-pad stack">
    <div className="row"><span className="feature-icon"><GraduationCap className="icon" /></span><h2>Study profile</h2></div>
    <details className="study-options">
      <summary>Edit study details</summary>
      <div>
        <form className="stack" onSubmit={save} aria-busy={busy}>
          <p className="small muted">{tabProfile ? "Your earlier choices were saved in this tab. Save them to keep them with your account."
            : "These optional details appear in your student workspace. Leave a field blank to remove it."}</p>
          <StudyFields profile={user.study_profile || tabProfile} />
          <Feedback>{feedback.error}</Feedback>
          <Feedback tone="success">{feedback.success}</Feedback>
          <button type="submit" className="btn btn-secondary" disabled={busy}>{busy ? "Saving…" : "Save study details"}</button>
        </form>
      </div>
    </details>
  </section>;
}
