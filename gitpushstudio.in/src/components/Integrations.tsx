"use client";

import { motion } from "framer-motion";
import { 
  Code2, 
  Terminal, 
  Box, 
  Cloud, 
  MessageSquare, 
  Database,
  Search,
  Zap
} from "lucide-react";

const integrationCategories = [
  {
    name: "Git Providers",
    items: ["GitHub", "GitLab", "Bitbucket", "Azure DevOps"],
    icon: Code2
  },
  {
    name: "Editors",
    items: ["VS Code", "Cursor", "Windsurf", "IntelliJ IDEA", "Android Studio", "Xcode"],
    icon: Terminal
  },
  {
    name: "Deployment",
    items: ["Vercel", "Netlify", "Railway", "Render", "AWS", "DigitalOcean"],
    icon: Cloud
  },
  {
    name: "Communication",
    items: ["Slack", "Discord", "Microsoft Teams", "Telegram"],
    icon: MessageSquare
  }
];

export default function Integrations() {
  return (
    <section id="integrations" className="py-24 bg-white dark:bg-black overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row items-center gap-16">
          <div className="flex-1">
            <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Ecosystem</h2>
            <p className="mt-4 text-3xl font-bold tracking-tight text-black dark:text-white sm:text-4xl">
              Connects with the tools you already love.
            </p>
            <p className="mt-6 text-lg text-zinc-600 dark:text-zinc-400">
              Git Push Studio integrates seamlessly with your existing development stack. 
              From code editors to deployment platforms, we've got you covered.
            </p>
            
            <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {integrationCategories.map((category) => (
                <div key={category.name} className="flex gap-4 p-4 rounded-xl border border-zinc-100 dark:border-zinc-800">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-white dark:text-black">
                    <category.icon size={20} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-black dark:text-white">{category.name}</h3>
                    <p className="mt-1 text-sm text-zinc-500">{category.items.slice(0, 3).join(", ")}...</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 relative">
            <div className="grid grid-cols-3 gap-4 rotate-12 scale-110 opacity-40 lg:opacity-100">
              {[...Array(9)].map((_, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.8 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="aspect-square rounded-2xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 flex items-center justify-center p-6 shadow-sm"
                >
                  <div className="h-full w-full rounded-xl bg-zinc-200 dark:bg-zinc-800 animate-pulse" />
                </motion.div>
              ))}
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-white via-transparent to-white dark:from-black dark:to-black" />
          </div>
        </div>
      </div>
    </section>
  );
}
