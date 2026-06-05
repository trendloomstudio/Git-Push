import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function BlogPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow pt-32 pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white sm:text-5xl">
              Blog
            </h1>
            <p className="mt-6 text-xl text-zinc-600 dark:text-zinc-400">
              The latest news, updates, and articles from the Git Push Studio team.
            </p>
          </div>

          <div className="mt-16 grid gap-12 lg:grid-cols-2">
            {[1, 2, 3, 4].map((i) => (
              <article key={i} className="flex flex-col items-start gap-4">
                <div className="aspect-[16/9] w-full rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
                <div className="flex items-center gap-4 text-xs">
                  <time dateTime="2026-06-04" className="text-zinc-500">June 4, 2026</time>
                  <span className="rounded-full bg-zinc-100 px-2 py-1 font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">Release</span>
                </div>
                <h2 className="text-2xl font-bold text-black dark:text-white hover:underline cursor-pointer">
                  Introducing Git Push Studio 1.0
                </h2>
                <p className="text-zinc-600 dark:text-zinc-400 line-clamp-3">
                  Today we are excited to announce the official release of Git Push Studio. 
                  A professional developer productivity platform that reimagines how you 
                  interact with your Git repositories.
                </p>
                <button className="text-sm font-bold text-black dark:text-white flex items-center gap-2 hover:gap-3 transition-all">
                  Read more &rarr;
                </button>
              </article>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
