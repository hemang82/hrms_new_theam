export default function Loading() {
  return (
    <div
      className="flex min-h-screen items-center justify-center bg-[var(--background)]"
      role="status"
      aria-live="polite"
      aria-label="Loading HRMS"
    >
      <div className="hrms-spinner-card">
        <div className="hrms-spinner-ring-wrap">
          <span className="hrms-spinner-ring" />
          <img
            src="/dist/images/logos/hrms_icon.png"
            alt="HRMS"
            className="hrms-spinner-logo"
          />
        </div>
        <p className="hrms-spinner-text">Loading...</p>
      </div>
    </div>
  );
}
