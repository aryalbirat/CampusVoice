import { BarChart3, ClipboardList, FilePlus, LockKeyhole, Route, ThumbsUp } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeading } from "../components/UI";
import { useAuth } from "../context/AuthContext";

const methods = [
  { title: "Automatic routing and priority", detail: "A category directs the grievance to its department. Category weight and urgency language set the service priority.", icon: Route },
  { title: "Possible duplicate suggestions", detail: "CampusVoice compares wording with recent public complaints in the same category. The suggestion is a review aid.", icon: ClipboardList },
  { title: "Community ranking", detail: "Students can change or remove their votes on eligible public reports. Wilson ranking considers the proportion and number of votes.", icon: BarChart3 },
];

export default function About() {
  const { user } = useAuth();
  return <div className="public-page">
    <PageHeading title="How CampusVoice works" description="A student grievance and community voting system designed for Southwestern State College." />
    <div className="two-cols">
      <section className="panel panel-pad stack">
        <h2>From filing to resolution</h2>
        <ol className="about-steps">
          <li><strong>Submit a case</strong><p>Add a clear title, category, and description. Save your reference number.</p></li>
          <li><strong>Follow your case</strong><p>The assigned office can acknowledge the grievance, record progress, and reply.</p></li>
          <li><strong>Review the outcome</strong><p>See the status history, any official response, and your notification when the case closes.</p></li>
        </ol>
      </section>
      <section className="privacy-card stack" id="privacy">
        <LockKeyhole className="icon" /><h2>Privacy and confidentiality</h2>
        <p><strong>Anonymous display</strong> hides your name from the case display. Your signed-in account still receives updates.</p>
        <p><strong>Restricted access</strong> routes the report to Student Support and keeps it out of public search and voting.</p>
        <p>Use synthetic examples in this academic prototype.</p>
      </section>
    </div>
    <section className="stack">
      <h2>What happens behind the scenes</h2>
      <div className="about-methods">{methods.map(({ title, detail, icon: Icon }) => <article key={title} className="panel panel-pad stack">
        <span className="feature-icon"><Icon className="icon" /></span><h3>{title}</h3><p className="prose-copy small">{detail}</p>
      </article>)}</div>
    </section>
    <div className="row">
      {user && user.role !== "citizen" ?
        <Link to="/dashboard" className="btn btn-primary"><ClipboardList className="icon" /> Open dashboard</Link> :
        <Link to="/submit" className="btn btn-primary"><FilePlus className="icon" /> File a grievance</Link>}
      <Link to="/reports" className="btn btn-secondary"><ThumbsUp className="icon" /> Browse community complaints</Link>
    </div>
  </div>;
}
