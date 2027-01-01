export default function PageBootLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Tracewave HRMS"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10070,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#F6F8FA',
      }}
    >
      <div className="hrms-spinner-card">
        <div className="hrms-spinner-ring-wrap">
          <span className="hrms-spinner-ring" />
          <img
            src="/dist/images/logos/hrms_icon.png"
            alt="Tracewave"
            className="hrms-spinner-logo"
          />
        </div>
        <p className="hrms-spinner-text">Loading workspace...</p>
      </div>
    </div>
  );
}
