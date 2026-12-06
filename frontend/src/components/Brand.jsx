import { MessageSquareText } from "lucide-react";
import { Link } from "react-router-dom";

export default function Brand({ onClick, inverted = false, compact = false }) {
  return <Link to="/" onClick={onClick} className={`brand-lockup${inverted ? " brand-inverted" : ""}`} aria-label="CampusVoice home">
    <span className="brand-mark"><MessageSquareText aria-hidden="true" /></span>
    {!compact && <span className="brand-type"><strong>CampusVoice</strong><small>Southwestern State College</small></span>}
  </Link>;
}
