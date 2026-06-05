"use client";

import { motion } from "framer-motion";
import { Download, ChevronRight, Terminal } from "lucide-react";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-white pt-24 pb-16 dark:bg-black md:pt-32 md:pb-32">
      {/* Background decoration */}
      <div className="absolute top-0 left-1/2 -z-10 h-[600px] w-full -translate-x-1/2 opacity-30 [background:radial-gradient(circle_at_center,rgba(0,0,0,0.1)_0,transparent_70%)] dark:opacity-20 dark:[background:radial-gradient(circle_at_center,rgba(255,255,255,0.15)_0,transparent_70%)]" />
      
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-sm font-medium text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400"
          >
            <span className="flex h-2 w-2 rounded-full bg-green-500" />
            Git Push Studio 1.0 is here
            <ChevronRight size={14} />
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-8 max-w-4xl text-5xl font-extrabold tracking-tight text-black dark:text-white sm:text-7xl"
          >
            Manage. Commit. <br />
            <span className="bg-gradient-to-r from-zinc-900 to-zinc-500 bg-clip-text text-transparent dark:from-white dark:to-zinc-500">
              Deploy with Confidence.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mt-8 max-w-2xl text-lg text-zinc-600 dark:text-zinc-400 sm:text-xl"
          >
            Git Push Studio is a unified desktop experience for developers. 
            Stop juggling between terminal, browser, and IDE. Manage all your 
            repositories in one place.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="mt-10 flex flex-col items-center gap-4 sm:flex-row"
          >
            <Link
              href="#download"
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-black px-8 text-lg font-semibold text-white transition-all hover:scale-105 hover:bg-zinc-800 dark:bg-white dark:text-black dark:hover:bg-zinc-200 sm:w-auto"
            >
              <Download size={20} />
              Download for macOS
            </Link>
            <Link
              href="#features"
              className="flex h-14 w-full items-center justify-center gap-2 rounded-full border border-zinc-200 bg-white px-8 text-lg font-semibold text-black transition-all hover:bg-zinc-50 dark:border-zinc-800 dark:bg-black dark:text-white dark:hover:bg-zinc-900 sm:w-auto"
            >
              View Features
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.4 }}
            className="relative mt-20 w-full max-w-5xl overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900"
          >
            {/* Placeholder for application preview screenshot */}
            <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-200 dark:bg-zinc-800">
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <p className="text-zinc-400 dark:text-zinc-500">Application Preview Interface</p>
                  <p className="mt-2 text-sm text-zinc-400 dark:text-zinc-500 italic">Coming Soon</p>
                </div>
              </div>
            </div>
            
            {/* macOS window controls mock */}
            <div className="absolute top-0 left-0 flex gap-1.5 p-4">
              <div className="h-3 w-3 rounded-full bg-red-400" />
              <div className="h-3 w-3 rounded-full bg-yellow-400" />
              <div className="h-3 w-3 rounded-full bg-green-400" />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.8 }}
            className="mt-16 flex flex-wrap justify-center gap-8 opacity-50 grayscale transition-all hover:grayscale-0"
          >
            <div className="flex items-center gap-2 font-semibold">
              <Terminal size={24} />
              GitHub
            </div>
            <div className="flex items-center gap-2 font-semibold text-orange-600">
              GitLab
            </div>
            <div className="flex items-center gap-2 font-semibold text-blue-600">
              Bitbucket
            </div>
            <div className="flex items-center gap-2 font-semibold text-blue-400">
              Vercel
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
