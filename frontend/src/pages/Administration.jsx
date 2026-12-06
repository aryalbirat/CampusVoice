import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Building2, LockKeyhole, Plus, UsersRound, X } from "lucide-react";
import { Link } from "react-router-dom";
import client, { errorMessage } from "../api/client";
import { EmptyState, Feedback, Loading, PageHeading, PasswordField, SectionHeading } from "../components/UI";

const base = "/api/admin";
const identity = (fields) => fields;
const departmentPayload = (fields) => ({ ...fields, department_id: Number(fields.department_id) });

export default function Administration() {
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ error: "", success: "" });
  const staffDialog = useRef(null);
  const staffName = useRef(null);
  const staffForm = useRef(null);

  useEffect(() => {
    const request = new AbortController();
    Promise.all([
      client.get(`${base}/departments`, { signal: request.signal }),
      client.get(`${base}/staff`, { signal: request.signal }),
    ]).then(([offices, members]) => {
      setDepartments(offices.data);
      setStaff(members.data);
    }).catch((issue) => {
      if (!request.signal.aborted) setFeedback({ error: errorMessage(issue, "Could not load administration."), success: "" });
    }).finally(() => { if (!request.signal.aborted) setLoading(false); });
    return () => request.abort();
  }, []);

  const save = async (event, method, path, toPayload, onSaved, success, reset = false) => {
    event.preventDefault();
    const form = event.currentTarget;
    setFeedback({ error: "", success: "" });
    setBusy(true);
    try {
      const fields = toPayload(Object.fromEntries(new FormData(form)));
      const { data } = await client[method](`${base}${path}`, fields);
      onSaved(data);
      if (reset) form.reset();
      setFeedback({ error: "", success });
    } catch (issue) {
      setFeedback({ error: errorMessage(issue, "Could not save changes."), success: "" });
    } finally {
      setBusy(false);
    }
  };

  const saveDepartment = (saved) => setDepartments((items) => [...items.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)));
  const saveStaff = (saved) => setStaff((items) => [...items.filter((item) => item.id !== saved.id), saved].sort((a, b) => a.name.localeCompare(b.name)));
  const departmentOptions = departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>);

  return <div className="portal-page">
    <Link to="/dashboard" className="text-link"><ArrowLeft className="icon" /> Back to dashboard</Link>
    <PageHeading title="Manage departments and staff" description="Maintain campus department names and assign staff access to the appropriate queue.">
      <Link to="/administration/governance" className="btn btn-secondary">Accounts &amp; moderation</Link>
    </PageHeading>
    <Feedback>{feedback.error}</Feedback>
    <Feedback tone="success">{feedback.success}</Feedback>
    {loading ? <div className="panel"><Loading>Loading administration…</Loading></div> :
      <div className="directory-grid">
        <section className="panel">
          <div className="panel-heading row"><span className="feature-icon"><Building2 className="icon" /></span>
            <SectionHeading title="Departments" detail={`${departments.length} campus offices`} /></div>
          <form className="panel-pad directory-create" onSubmit={(event) => save(event, "post", "/departments", identity, saveDepartment, "Department created.", true)}>
            <label className="field">New department name<input className="control" name="name" required minLength={2} maxLength={100} /></label>
            <button className="btn btn-primary" disabled={busy}><Plus className="icon" /> Create department</button>
          </form>
          <div className="directory-list">
            {departments.map((department) => <form key={`${department.id}:${department.name}`} className="office-row"
              onSubmit={(event) => save(event, "patch", `/departments/${department.id}`, identity, saveDepartment, "Department renamed.")}>
              <input aria-label={`Name of ${department.name}`} className="control" name="name" required minLength={2} maxLength={100} defaultValue={department.name} />
              <button className="btn btn-secondary" disabled={busy}>Rename</button>
              {department.handles_restricted && <p className="small muted row"><LockKeyhole className="icon" /> Handles restricted complaints</p>}
            </form>)}
            {departments.length === 0 && <EmptyState title="No departments yet" />}
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading row row-between">
            <div className="row"><span className="feature-icon"><UsersRound className="icon" /></span>
              <SectionHeading title="Staff directory" detail={`${staff.length} staff accounts`} /></div>
            <button className="btn btn-primary" disabled={!departments.length} onClick={() => {
              setFeedback({ error: "", success: "" });
              staffDialog.current?.showModal();
              staffName.current?.focus();
            }}><Plus className="icon" /> Add staff</button>
          </div>
          <div className="directory-list">
            {staff.map((member) => <form key={`${member.id}:${member.department_id}`} className="staff-row"
              onSubmit={(event) => save(event, "patch", `/staff/${member.id}`, departmentPayload, saveStaff, "Staff assignment saved.")}>
              <div className="staff-identity"><span className="profile-avatar" aria-hidden="true">{member.name.slice(0, 1)}</span>
                <div><strong>{member.name}</strong><p className="small muted">{member.email}</p></div>
              </div>
              <select aria-label={`Department for ${member.name}`} className="control" name="department_id" required defaultValue={member.department_id ?? ""}>
                <option value="" disabled>Choose a department</option>{departmentOptions}
              </select>
              <button className="btn btn-secondary" disabled={busy}>Save assignment</button>
            </form>)}
            {staff.length === 0 && <EmptyState title="No staff accounts yet" description="Create a staff account and assign its campus office." />}
          </div>
        </section>
      </div>}
    <dialog className="action-dialog" ref={staffDialog} aria-labelledby="new-staff" onClose={() => staffForm.current?.reset()}>
      <div className="panel-pad stack">
        <div className="row row-between"><h2 id="new-staff">Create staff account</h2>
          <button type="button" className="btn btn-quiet btn-icon" aria-label="Close staff form" onClick={() => staffDialog.current?.close()}><X className="icon" /></button>
        </div>
        <form className="stack" ref={staffForm} onSubmit={(event) => save(event, "post", "/staff", departmentPayload, (record) => {
          saveStaff(record);
          staffDialog.current?.close();
        }, "Staff account created.", true)}>
          <label className="field">Staff name<input ref={staffName} className="control" name="name" required minLength={2} maxLength={100} /></label>
          <label className="field">Staff email<input className="control" name="email" type="email" required /></label>
          <PasswordField id="staff-password" name="password" label="Initial password" minLength={10} maxLength={72} autoComplete="new-password" required />
          <label className="field">Staff department<select className="control" name="department_id" required defaultValue="">
            <option value="" disabled>Choose a department</option>{departmentOptions}</select></label>
          <Feedback>{feedback.error}</Feedback>
          <button className="btn btn-primary" disabled={busy}>Create staff account</button>
        </form>
      </div>
    </dialog>
  </div>;
}
