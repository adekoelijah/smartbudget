import { useUser } from "../../../../context/useUser";
import DeviceList from "../DeviceList";
import { Card } from "../FormParts";
import PasswordCard from "../PasswordCard";

const SecuritySettings = () => {
  const { user } = useUser();

  return (
    <div className="space-y-6">
      {user?.authProvider === "google" ? (
        <Card title="Password">
          <p className="text-sm leading-6 text-slate-600">You sign in with Google. Manage your password and two-step verification in your Google account.</p>
        </Card>
      ) : (
        <PasswordCard />
      )}
      <DeviceList />
    </div>
  );
};

export default SecuritySettings;
