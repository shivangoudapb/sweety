export function ErrorBanner({ message, onRetry }) {
  if (!message) {
    return null;
  }
  return (
    <div className="banner banner-error" role="alert">
      <span>{message}</span>
      {onRetry ? (
        <button type="button" className="btn btn-text" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </div>
  );
}
