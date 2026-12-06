import { useId } from "react";

export default function StudyFields({ profile }) {
  const id = useId();
  return <div className="stack">
    <div className="field"><label htmlFor={`${id}-programme`}>Programme</label>
      <select id={`${id}-programme`} className="control" name="programme" defaultValue={profile?.programme || ""}>
        <option value="">Select programme</option>
        {["BCA", "BBM", "BBS", "BSW", "Other"].map((value) => <option key={value}>{value}</option>)}
      </select>
    </div>
    <div className="form-grid">
      <div className="field"><label htmlFor={`${id}-semester`}>Semester</label>
        <select id={`${id}-semester`} className="control" name="semester" defaultValue={profile?.semester || ""}>
          <option value="">Select if applicable</option>
          {Array.from({ length: 8 }, (_, index) => index + 1)
            .map((value) => <option key={value} value={value}>Semester {value}</option>)}
        </select>
      </div>
      <div className="field"><label htmlFor={`${id}-year`}>Academic year</label>
        <select id={`${id}-year`} className="control" name="academic_year" defaultValue={profile?.academic_year || ""}>
          <option value="">Select academic year</option>
          {[1, 2, 3, 4].map((value) => <option key={value} value={value}>Year {value}</option>)}
        </select>
      </div>
    </div>
  </div>;
}
