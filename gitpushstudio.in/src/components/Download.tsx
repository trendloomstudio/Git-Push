"use client";

import { motion } from "framer-motion";
import { Apple, Laptop, Terminal, ArrowRight } from "lucide-react";
import Link from "next/link";

export default function Download() {
  return (
    <section id="download" className="py-24 bg-black text-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-gradient-to-br from-zinc-900 to-black p-8 md:p-16 border border-zinc-800 shadow-2xl overflow-hidden relative">
          {/* Decorative glow */}
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/2 h-[400px] w-[400px] rounded-full bg-white/5 blur-[100px]" />
          
          <div className="relative z-10 flex flex-col lg:flex-row items-center gap-16">
            <div className="flex-1 text-center lg:text-left">
              <h2 className="text-3xl font-bold tracking-tight sm:text-5xl">Ready to streamline your workflow?</h2>
              <p className="mt-6 text-xl text-zinc-400">
                Download Git Push Studio today and experience the future of repository management. 
                Free for individual developers.
              </p>
              
              <div className="mt-10 flex flex-col sm:flex-row justify-center lg:justify-start gap-4">
                <Link
                  href="#"
                  className="flex items-center justify-center gap-3 rounded-xl bg-white px-8 py-4 text-black font-bold transition-all hover:scale-105"
                >
                  <Apple size={24} />
                  <div>
                    <div className="text-xs uppercase opacity-60">Download for</div>
                    <div className="text-lg">macOS</div>
                  </div>
                </Link>
                <Link
                  href="#"
                  className="flex items-center justify-center gap-3 rounded-xl border border-zinc-700 bg-zinc-800 px-8 py-4 text-white font-bold transition-all hover:scale-105 hover:bg-zinc-700"
                >
                  <Laptop size={24} />
                  <div>
                    <div className="text-xs uppercase opacity-60">Download for</div>
                    <div className="text-lg">Windows</div>
                  </div>
                </Link>
              </div>
              
              <div className="mt-8 flex flex-wrap justify-center lg:justify-start gap-6 text-sm text-zinc-500">
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500" />
                  v1.0.4 Latest
                </span>
                <Link href="#" className="hover:text-white underline underline-offset-4">Release Notes</Link>
                <Link href="#" className="hover:text-white underline underline-offset-4">Documentation</Link>
              </div>
            </div>

            <div className="flex-1 w-full max-w-md">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-8 backdrop-blur-sm">
                <div className="flex items-center gap-4 mb-8">
                  <div className="h-12 w-12 rounded-full bg-white text-black flex items-center justify-center">
                    <Terminal size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold">Open Source</h3>
                    <p className="text-sm text-zinc-500">Core library is open source</p>
                  </div>
                </div>
                <p className="text-zinc-400 text-sm mb-6">
                  Want to contribute or build your own integrations? Check out our 
                  core repository and developer documentation.
                </p>
                <Link href="#" className="inline-flex items-center gap-2 text-white font-semibold hover:gap-4 transition-all">
                  View on GitHub <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
