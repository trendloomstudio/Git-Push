import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Shield, Sparkles, Heart } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-grow pt-32 pb-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-4xl font-extrabold tracking-tight text-black dark:text-white sm:text-5xl">
              About Git Push Studio
            </h1>
            <p className="mt-6 text-xl text-zinc-600 dark:text-zinc-400">
              We build professional-grade tools to empower developers. Our goal is to unify 
              the power of the Git command line with the fluid speed of a modern desktop application.
            </p>
          </div>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            <div className="p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-purple-500 text-white mb-6">
                <Sparkles size={24} />
              </div>
              <h3 className="text-xl font-bold text-black dark:text-white">Productivity First</h3>
              <p className="mt-4 text-zinc-600 dark:text-zinc-400">
                Stop jumping between tabs. Access your repositories, branch graphs, diff logs, and deployments in a single command center.
              </p>
            </div>

            <div className="p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500 text-white mb-6">
                <Shield size={24} />
              </div>
              <h3 className="text-xl font-bold text-black dark:text-white">Secure by Default</h3>
              <p className="mt-4 text-zinc-600 dark:text-zinc-400">
                We believe in local-first security. Your credentials and Git history never touch our servers. Security belongs to you.
              </p>
            </div>

            <div className="p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500 text-white mb-6">
                <Heart size={24} />
              </div>
              <h3 className="text-xl font-bold text-black dark:text-white">Built for Creators</h3>
              <p className="mt-4 text-zinc-600 dark:text-zinc-400">
                Crafted with attention to detail. Micro-interactions, system integrations, and a beautiful design language built to last.
              </p>
            </div>
          </div>

          <div className="mt-20 border-t border-zinc-200 pt-16 dark:border-zinc-800">
            <h2 className="text-3xl font-bold text-black dark:text-white">Our Story</h2>
            <p className="mt-6 text-lg text-zinc-600 dark:text-zinc-400 max-w-4xl">
              Git Push Studio started out of a simple frustration: managing multiple Git accounts, tracking commits, 
              and watching deployments should not require having 10 terminal tabs, 3 browser dashboards, and multiple 
              SSH setups open. We set out to design a lightning-fast, native desktop application that simplifies the 
              Git developer workspace without hiding the core shell CLI mechanics that developers love.
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
