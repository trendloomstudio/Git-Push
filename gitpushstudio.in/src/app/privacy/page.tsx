import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow pt-32 pb-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="prose prose-zinc dark:prose-invert">
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">
              Privacy Policy
            </h1>
            <p className="mt-2 text-sm text-zinc-500">Last updated: June 5, 2026</p>
            
            <div className="mt-8 space-y-8 text-zinc-600 dark:text-zinc-400">
              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">1. Introduction</h2>
                <p className="mt-2">
                  At Git Push Studio, we respect your privacy. Because Git Push Studio is a local-first desktop application,
                  we do not host your repositories, store your SSH keys, or have access to your OAuth login tokens on our servers.
                  Your development activity is strictly private to your machine.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">2. Local Storage and Credentials</h2>
                <p className="mt-2">
                  Any authentication data (such as personal access tokens, OAuth sessions, or SSH keys) is stored securely 
                  using your operating system's native keychain system (macOS Keychain or Windows Credential Manager). 
                  Git Push Studio does not copy, sync, or transmit these details to any remote servers other than the official 
                  endpoints of the Git providers (GitHub, GitLab, Bitbucket) that you configure.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">3. Telemetry and Analytics</h2>
                <p className="mt-2">
                  We collect minimal, anonymous telemetry to help us diagnose performance bugs and prioritize features. 
                  This telemetry does not include code diffs, repository names, commit messages, username profiles, or any 
                  personally identifiable information. You can opt-out of all telemetry in the application settings.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">4. Third-Party Services</h2>
                <p className="mt-2">
                  When you connect your GitHub, GitLab, or Bitbucket account, you are authenticated directly with those services. 
                  Their respective privacy policies govern the information they collect when you interact with their API endpoints.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">5. Changes to This Policy</h2>
                <p className="mt-2">
                  We may update our Privacy Policy from time to time. We will notify you of any changes by posting the new 
                  policy on this page and updating the "Last updated" date at the top.
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
