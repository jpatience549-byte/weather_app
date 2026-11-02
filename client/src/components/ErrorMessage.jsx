import { FiAlertCircle } from "react-icons/fi";

function ErrorMessage({ message }) {
  return <div className="error-message" role="alert"><FiAlertCircle aria-hidden="true" />{message}</div>;
}

export default ErrorMessage;
