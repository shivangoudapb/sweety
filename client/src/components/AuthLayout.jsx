export function AuthLayout({ title, children, footer }) {
  return (
    <div className="auth-shell">
      <aside className="auth-aside" aria-hidden="true">
        <div className="auth-aside-inner">
          <p className="auth-mark">Sweety</p>
          <p className="auth-lead">Four check-ins a day. Calm trends over time.</p>
        </div>
      </aside>
      <div className="auth-main">
        <div className="auth-card card">
          <h1 className="auth-title">{title}</h1>
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}
