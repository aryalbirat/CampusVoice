import { ShieldCheck } from "lucide-react";
import image from "../assets/campus-community.webp";

export default function AuthFrame({ title, description, children }) {
  return <div className="container auth-section">
    <aside className="auth-editorial" aria-label="About CampusVoice">
      <div className="stack auth-editorial-content">
        <ShieldCheck className="icon" aria-hidden="true" />
        <h2>For the SWSC community</h2>
        <p>Report a campus concern, reach the right department, and follow what happens next.</p>
        <p className="small">Academic prototype · Use synthetic accounts</p>
      </div>
      <img src={image} width="1130" height="848" alt="" />
    </aside>
    <section className="auth-form-panel">
      <div className="stack" style={{ gap: ".45rem" }}>
        <h1>{title}</h1>
        <p className="prose-copy">{description}</p>
      </div>
      {children}
    </section>
  </div>;
}
