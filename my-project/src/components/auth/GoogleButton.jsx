import { useLocation } from "react-router-dom";

import { returnPath } from "../../pages/auth/loginForm";
import { googleLogin } from "../../services/authService";
import { markGoogleStart } from "../../utils/googleSignIn";
import { BUTTON } from "../ui/buttonStyles";

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
    <path fill="#4285F4" d="M22.6 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8Z" />
    <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z" />
    <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8Z" />
    <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8c.9-2.6 3.3-4.5 6.2-4.5Z" />
  </svg>
);

const GoogleButton = ({ disabled }) => {
  const { state } = useLocation();

  const start = () => {
    markGoogleStart(returnPath(state));
    googleLogin();
  };

  return (
    <button type="button" onClick={start} disabled={disabled} className={`${BUTTON.secondary} h-12 w-full`}>
      <GoogleMark />
      Continue with Google
    </button>
  );
};

export default GoogleButton;
