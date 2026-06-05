import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow pt-32 pb-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="prose prose-zinc dark:prose-invert">
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">
              Terms of Service
            </h1>
            <p className="mt-2 text-sm text-zinc-500">Last updated: June 5, 2026</p>
            
            <div className="mt-8 space-y-8 text-zinc-600 dark:text-zinc-400">
              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">1. Agreement to Terms</h2>
                <p className="mt-2">
                  By downloading, installing, or using Git Push Studio, you agree to be bound by these Terms of Service. 
                  If you do not agree to these terms, do not download, install, or use the software.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">2. License Grant</h2>
                <p className="mt-2">
                  We grant you a personal, non-transferable, non-exclusive license to use the Git Push Studio desktop application 
                  on compatible devices owned or controlled by you, in accordance with these terms.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">3. User Conduct</h2>
                <p className="mt-2">
                  You agree to use Git Push Studio only for lawful purposes. You shall not attempt to reverse engineer, 
                  modify, or distribute the application binary without our prior written consent.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">4. Intellectual Property</h2>
                <p className="mt-2">
                  All rights, titles, and interests in and to Git Push Studio, including logos, designs, custom components, 
                  and proprietary code, remain the exclusive property of the Git Push Studio team and its licensors.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-bold text-black dark:text-white">5. Disclaimer of Warranties</h2>
                <p className="mt-2">
                  Git Push Studio is provided "AS IS", without warranty of any kind, express or implied. In no event shall the 
                  authors or copyright holders be liable for any claim, damages, or other liability arising from, out of, or 
                  in connection with the software or the use of the software.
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
