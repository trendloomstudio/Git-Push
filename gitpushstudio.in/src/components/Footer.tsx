import Link from "next/link";
import { Terminal, Send, Users, Mail } from "lucide-react";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-black">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-5">
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black text-white dark:bg-white dark:text-black">
                <span className="font-bold">GP</span>
              </div>
              <span className="text-xl font-bold tracking-tight">Git Push Studio</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm text-zinc-600 dark:text-zinc-400">
              The professional developer productivity platform. Manage your repositories, 
              streamline your commits, and deploy with confidence.
            </p>
            <div className="mt-6 flex gap-4">
              <Link href="#" className="text-zinc-400 hover:text-black dark:hover:text-white">
                <Terminal size={20} />
              </Link>
              <Link href="#" className="text-zinc-400 hover:text-black dark:hover:text-white">
                <Send size={20} />
              </Link>
              <Link href="#" className="text-zinc-400 hover:text-black dark:hover:text-white">
                <Users size={20} />
              </Link>
              <Link href="#" className="text-zinc-400 hover:text-black dark:hover:text-white">
                <Mail size={20} />
              </Link>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">Product</h3>
            <ul className="mt-4 space-y-2">
              <li><Link href="#features" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Features</Link></li>
              <li><Link href="#integrations" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Integrations</Link></li>
              <li><Link href="#download" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Download</Link></li>
              <li><Link href="#" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Documentation</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">Company</h3>
            <ul className="mt-4 space-y-2">
              <li><Link href="#" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">About</Link></li>
              <li><Link href="#" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Blog</Link></li>
              <li><Link href="#roadmap" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Roadmap</Link></li>
              <li><Link href="#" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Contact</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-zinc-900 dark:text-zinc-100">Legal</h3>
            <ul className="mt-4 space-y-2">
              <li><Link href="#" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Privacy Policy</Link></li>
              <li><Link href="#" className="text-sm text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white">Terms of Service</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-zinc-200 pt-8 dark:border-zinc-800">
          <p className="text-center text-xs text-zinc-500 dark:text-zinc-500">
            &copy; {currentYear} Git Push Studio. All rights reserved. Built for developers, by developers.
          </p>
        </div>
      </div>
    </footer>
  );
}
