"use client";

import { motion } from "framer-motion";
import { CheckCircle2, Circle, Clock } from "lucide-react";

const roadmap = [
  {
    version: "Version 1.0",
    status: "Released",
    items: [
      "Repository management dashboard",
      "GitHub, GitLab, & Bitbucket integration",
      "Smart commit workflow",
      "Branch management",
      "Secure credential storage"
    ],
    icon: CheckCircle2,
    color: "text-green-500"
  },
  {
    version: "Version 2.0",
    status: "In Development",
    items: [
      "AI-powered commit assistant",
      "Integrated deployment dashboard",
      "Advanced workflow automation",
      "Multi-account sync",
      "Performance optimizations"
    ],
    icon: Clock,
    color: "text-blue-500"
  },
  {
    version: "Version 3.0",
    status: "Planned",
    items: [
      "Team collaboration features",
      "Enterprise audit logs",
      "Custom integration builder",
      "Advanced repository analytics",
      "Mobile companion app"
    ],
    icon: Circle,
    color: "text-zinc-400"
  }
];

export default function Roadmap() {
  return (
    <section id="roadmap" className="py-24 bg-white dark:bg-black">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center mb-16">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Future</h2>
          <p className="mt-4 text-3xl font-bold tracking-tight text-black dark:text-white sm:text-4xl">
            Our vision for the future.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3">
          {roadmap.map((milestone, index) => (
            <motion.div
              key={milestone.version}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="relative p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/50"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-black dark:text-white">{milestone.version}</h3>
                <milestone.icon className={milestone.color} size={24} />
              </div>
              <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-6 ${milestone.color} bg-white dark:bg-black border border-current`}>
                {milestone.status}
              </span>
              <ul className="space-y-4">
                {milestone.items.map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400">
                    <div className={`mt-1 h-1.5 w-1.5 rounded-full shrink-0 ${milestone.color} bg-current`} />
                    {item}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
