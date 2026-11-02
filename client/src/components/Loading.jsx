function Loading() {
  return (
    <div className="loading-grid" role="status" aria-label="Loading weather">
      <div className="card skeleton skeleton-hero" />
      <div className="card skeleton skeleton-insights" />
      <div className="card skeleton skeleton-hourly" />
      <div className="card skeleton skeleton-rain" />
      <span className="sr-only">Loading weather...</span>
    </div>
  );
}

export default Loading;
