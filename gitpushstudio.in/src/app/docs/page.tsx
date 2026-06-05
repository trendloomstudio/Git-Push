import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function DocsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow pt-32 pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row gap-16">
            <aside className="w-full lg:w-64 shrink-0">
              <nav className="sticky top-32">
                <h3 className="text-sm font-bold uppercase tracking-wider text-zinc-500">Getting Started</h3>
                <ul className="mt-4 space-y-2">
                  <li><a href="#" className="text-black dark:text-white font-bold">Introduction</a></li>
                  <li><a href="#" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">Installation</a></li>
                  <li><a href="#" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">Quick Start</a></li>
                </ul>

                <h3 className="mt-10 text-sm font-bold uppercase tracking-wider text-zinc-500">Core Concepts</h3>
                <ul className="mt-4 space-y-2">
                  <li><a href="#" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">Repository Management</a></li>
                  <li><a href="#" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">Authentication</a></li>
                  <li><a href="#" className="text-zinc-600 dark:text-zinc-400 hover:text-black dark:hover:text-white">Commit Workflow</a></li>
                </ul>
              </nav>
            </aside>

            <article className="flex-1 max-w-3xl prose prose-zinc dark:prose-invert">
              <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white">
                Documentation
              </h1>
              <p className="mt-6 text-xl text-zinc-600 dark:text-zinc-400">
                Welcome to the Git Push Studio documentation. Learn how to manage 
                your repositories, automate your workflows, and increase your productivity.
              </p>
              
              <div className="mt-12 grid gap-6 sm:grid-cols-2">
                <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
                  <h3 className="font-bold">Installation</h3>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Get up and running on macOS or Windows in minutes.</p>
                  <a href="#" className="mt-4 inline-block text-sm font-bold">Learn more &rarr;</a>
                </div>
                <div className="p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
                  <h3 className="font-bold">Quick Start</h3>
                  <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">Connect your first account and clone your first repository.</p>
                  <a href="#" className="mt-4 inline-block text-sm font-bold">Learn more &rarr;</a>
                </div>
              </div>

              <h2 className="mt-16 text-2xl font-bold text-black dark:text-white">What is Git Push Studio?</h2>
              <p className="mt-4 text-zinc-600 dark:text-zinc-400">
                Git Push Studio is a native desktop application designed to provide 
                a unified experience for Git repository management. It combines the 
                power of the command line with the ease of a modern graphical interface.
              </p>
            </article>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
