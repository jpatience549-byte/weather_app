function ErrorMessage({ message }) {
  if (!message) return null;

  return (
    <div className="error-message">
      <h3>⚠️ Oops!</h3>
      <p>{message}</p>
    </div>
  );
}

export default ErrorMessage;