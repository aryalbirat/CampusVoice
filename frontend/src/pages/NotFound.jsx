import { FileQuestion } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/UI";

export default function NotFound() {
  return <div className="public-page">
    <h1>Page unavailable</h1>
    <div className="panel"><EmptyState icon={FileQuestion} title="This address does not lead to a CampusVoice page."
      description="Start at the home page or browse public complaints.">
      <div className="row"><Link to="/" className="btn btn-primary">Go to home</Link><Link to="/reports" className="btn btn-secondary">Community feed</Link></div>
    </EmptyState></div>
  </div>;
}
