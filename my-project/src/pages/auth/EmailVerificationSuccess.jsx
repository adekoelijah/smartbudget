import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

import AuthLayout from "../../components/auth/AuthLayout";
import FormMessage from "../../components/auth/FormMessage";
import { BUTTON } from "../../components/ui/buttonStyles";

const EmailVerificationSuccess = () => (
  <AuthLayout title="Email verified" description="Your address is confirmed.">
    <FormMessage tone="success">You can now sign in to your account.</FormMessage>
    <Link to="/login" className={`${BUTTON.primary} mt-6 h-12 w-full`}>
      Go to sign in
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  </AuthLayout>
);

export default EmailVerificationSuccess;
