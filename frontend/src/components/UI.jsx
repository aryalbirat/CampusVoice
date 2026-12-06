import { useState } from "react";
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, Eye, EyeOff, Inbox, Info } from "lucide-react";

export function PageHeading({ title, description, context, children }) {
  return <header className="page-heading">
    <div>
      {context && <p className="context-label">{context}</p>}
      <h1>{title}</h1>
      {description && <p>{description}</p>}
    </div>
    {children}
  </header>;
}

export function SectionHeading({ title, detail, children }) {
  return <div className="section-heading"><div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>{children}</div>;
}

export function Feedback({ tone = "error", children }) {
  if (!children) return null;
  const Icon = tone === "success" ? CircleCheck : tone === "info" ? Info : CircleAlert;
  return <div className={`feedback feedback-${tone}`} role={tone === "error" ? "alert" : "status"}>
    <Icon className="icon" aria-hidden="true" /><div>{children}</div>
  </div>;
}

export function EmptyState({ title, description, icon: Icon = Inbox, children }) {
  return <div className="empty"><Icon className="icon" aria-hidden="true" /><h3>{title}</h3>
    {description && <p>{description}</p>}{children}
  </div>;
}

export function Loading({ children = "Loading…" }) {
  return <div className="loading" role="status"><span className="spinner" aria-hidden="true" />{children}</div>;
}

export function PasswordField({ id, label = "Password", hint, ...props }) {
  const [visible, setVisible] = useState(false);
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    <div className="password-control">
      <input className="control" id={id} type={visible ? "text" : "password"} aria-describedby={hint ? `${id}-hint` : undefined} {...props} />
      <button type="button" className="btn btn-quiet btn-icon" aria-label={visible ? "Hide password" : "Show password"}
        aria-controls={id} aria-pressed={visible} onClick={() => setVisible(!visible)}>
        {visible ? <EyeOff className="icon" /> : <Eye className="icon" />}
      </button>
    </div>
    {hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>;
}

export function Stats({ items, label }) {
  return <dl className="panel stats" aria-label={label}>
    {items.map(({ title, value, hint, icon: Icon }) => <div key={title} className="stat">
      <dt className="stat-label">{Icon && <Icon className="icon" aria-hidden="true" />}{title}</dt>
      <dd className="stat-value">{value}</dd>
      {hint && <dd className="stat-hint">{hint}</dd>}
    </div>)}
  </dl>;
}

export function Pager({ page, lastPage, onChange, label, numbers = false }) {
  if (page === 1 && lastPage <= 1) return null;
  const visible = [...new Set([1, page - 1, page, page + 1, lastPage])].filter((item) => item >= 1 && item <= lastPage);
  return <nav className="pagination" aria-label={label}>
    <span>Page {page}{Number.isFinite(lastPage) ? ` of ${lastPage}` : ""}</span>
    <div className="row">
      <button type="button" className="btn btn-secondary btn-icon" aria-label="Previous page" disabled={page <= 1}
        onClick={() => onChange(page - 1)}><ArrowLeft className="icon" /></button>
      {numbers && visible.map((item) => <button type="button" key={item} className="btn btn-secondary"
        aria-current={page === item ? "page" : undefined} onClick={() => onChange(item)}>{item}</button>)}
      <button type="button" className="btn btn-secondary btn-icon" aria-label="Next page" disabled={page >= lastPage}
        onClick={() => onChange(page + 1)}><ArrowRight className="icon" /></button>
    </div>
  </nav>;
}
