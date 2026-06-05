"use client";

import { motion } from "framer-motion";
import { 
  UserPlus, 
  Search, 
  Edit3, 
  Eye, 
  Send, 
  Activity 
} from "lucide-react";

const steps = [
  {
    title: "Connect Git Account",
    description: "Securely authenticate using GitHub, GitLab, or Bitbucket OAuth.",
    icon: UserPlus,
  },
  {
    title: "Discover Repositories",
    description: "Automatically view and manage all your repositories in one dashboard.",
    icon: Search,
  },
  {
    title: "Make Changes",
    description: "Track modifications, stage files, and prepare your commits.",
    icon: Edit3,
  },
  {
    title: "Review Changes",
    description: "Double-check your diffs, commit messages, and branch status.",
    icon: Eye,
  },
  {
    title: "Push Repository",
    description: "Manually trigger the push process with a single click.",
    icon: Send,
  },
  {
    title: "Monitor Deployment",
    description: "Track live deployments and repository activity in real-time.",
    icon: Activity,
  }
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 bg-zinc-50 dark:bg-zinc-900/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center mb-16">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Workflow</h2>
          <p className="mt-4 text-3xl font-bold tracking-tight text-black dark:text-white sm:text-4xl">
            Streamlined from start to finish.
          </p>
        </div>

        <div className="relative">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="relative flex flex-col items-center text-center group"
              >
                {/* Connector Line (Desktop / Tablet) */}
                {index < steps.length - 1 && (
                  <div
                    className={`absolute top-8 -translate-y-1/2 left-1/2 w-[calc(100%+2rem)] h-0.5 bg-zinc-200 dark:bg-zinc-800 z-0 hidden ${
                      index === 2 ? "lg:hidden xl:block" : "lg:block"
                    }`}
                  />
                )}

                <div className="relative z-10 flex h-16 w-16 items-center justify-center rounded-full border-4 border-zinc-50 bg-black text-white dark:border-zinc-900 dark:bg-white dark:text-black transition-transform group-hover:scale-110">
                  <step.icon size={24} />
                  <div className="absolute -top-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-black dark:bg-zinc-700 dark:text-white">
                    {index + 1}
                  </div>
                </div>
                <h3 className="mt-6 text-sm font-bold text-black dark:text-white uppercase tracking-tight">{step.title}</h3>
                <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400 px-4">
                  {step.description}
                </p>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
