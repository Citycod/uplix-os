import { getCurrentWorkspace } from "@/features/identity/queries";
import { SettingsForm } from "@/features/identity/components/settings-form";
import { signOut } from "@/features/identity/actions";
import { DeleteAccountForm } from "@/features/identity/components/delete-account-form";
import { PwaSettings } from "@/features/notifications/components/pwa-settings";

export const dynamic = "force-dynamic";
export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { workspace, user } = await getCurrentWorkspace();
  return (
    <div className="page-wrap settings-page">
      <p className="overline">YOUR WORKSPACE</p>
      <h1>Settings<span className="accent-period">.</span></h1>
      <p className="page-subtitle">Manage the basics for your personal workspace.</p>
      <section className="settings-panel" aria-labelledby="preferences-title">
        <h2 id="preferences-title">Preferences</h2>
        <SettingsForm initial={{ name: workspace.name, timezone: workspace.timezone, currency: workspace.default_currency.trim() }} />
      </section>
      <section className="settings-panel" aria-labelledby="account-title">
        <h2 id="account-title">Account</h2>
        <p className="settings-email">Signed in as {user.email}</p>
        <form action={signOut}><button className="secondary-button" type="submit">Sign out</button></form>
      </section>
      <section className="settings-panel" aria-labelledby="device-title">
        <h2 id="device-title">App and reminders</h2>
        <PwaSettings />
      </section>
      <section className="settings-panel settings-danger-panel" aria-labelledby="delete-account-title">
        <h2 id="delete-account-title">Delete account</h2>
        <p>Deleting the account permanently removes your UPLIX login and all data in this personal workspace.</p>
        <DeleteAccountForm email={user.email ?? ""} />
      </section>
    </div>
  );
}
