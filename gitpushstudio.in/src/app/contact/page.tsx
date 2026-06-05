import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Mail, MessageSquare, Globe, Terminal } from "lucide-react";

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow pt-32 pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white sm:text-5xl">
              Get in Touch
            </h1>
            <p className="mt-6 text-xl text-zinc-600 dark:text-zinc-400">
              Have questions, feedback, or need enterprise support? Our team is here to help.
            </p>
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-2">
            {/* Contact Form */}
            <div className="p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/30 backdrop-blur-sm shadow-sm">
              <h3 className="text-xl font-bold text-black dark:text-white mb-6">Send us a message</h3>
              <form className="space-y-6">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Name</label>
                  <input
                    type="text"
                    id="name"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black shadow-sm focus:border-black focus:ring-black dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:focus:border-white dark:focus:ring-white text-sm"
                    placeholder="Your Name"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Email Address</label>
                  <input
                    type="email"
                    id="email"
                    className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black shadow-sm focus:border-black focus:ring-black dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:focus:border-white dark:focus:ring-white text-sm"
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="message" className="block text-sm font-medium text-zinc-700 dark:text-zinc-300">Message</label>
                  <textarea
                    id="message"
                    rows={4}
                    className="mt-1 block w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-black shadow-sm focus:border-black focus:ring-black dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:focus:border-white dark:focus:ring-white text-sm"
                    placeholder="How can we help?"
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center rounded-lg bg-black px-6 py-3 font-semibold text-white transition-colors hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200"
                >
                  Send Message
                </button>
              </form>
            </div>

            {/* Direct Details */}
            <div className="flex flex-col justify-between space-y-12">
              <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-1">
                <div className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-black dark:bg-zinc-800 dark:text-white">
                    <Mail size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-black dark:text-white">General Support</h4>
                    <p className="mt-1 text-sm text-zinc-500">For issues or inquiries about the platform.</p>
                    <a href="mailto:support@gitpushstudio.in" className="mt-2 block text-sm font-semibold text-black dark:text-white hover:underline">
                      support@gitpushstudio.in
                    </a>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-black dark:bg-zinc-800 dark:text-white">
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-black dark:text-white">Community & Chat</h4>
                    <p className="mt-1 text-sm text-zinc-500">Connect with fellow developers in our Discord.</p>
                    <a href="#" className="mt-2 block text-sm font-semibold text-black dark:text-white hover:underline">
                      Join the discussion &rarr;
                    </a>
                  </div>
                </div>

                <div className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-black dark:bg-zinc-800 dark:text-white">
                    <Terminal size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-black dark:text-white">GitHub Project</h4>
                    <p className="mt-1 text-sm text-zinc-500">Report issues, request features, or check code.</p>
                    <a href="https://github.com/gitpushstudio" className="mt-2 block text-sm font-semibold text-black dark:text-white hover:underline">
                      github.com/gitpushstudio
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
