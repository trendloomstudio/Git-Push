"use client";

import { motion } from "framer-motion";
import { 
  Shield, 
  Zap, 
  GitBranch, 
  Layout, 
  Lock, 
  Cpu, 
  Users, 
  CheckCircle,
  Globe,
  Terminal,
  MousePointer2,
  Bell
} from "lucide-react";

const features = [
  {
    title: "Repository Management",
    description: "Multi-repository support with automatic discovery and organization. Clone and manage all your projects from a single dashboard.",
    icon: Layout,
  },
  {
    title: "Account Integration",
    description: "Seamless integration with GitHub, GitLab, and Bitbucket. Switch between multiple accounts effortlessly.",
    icon: Globe,
  },
  {
    title: "Authentication Center",
    description: "Securely store OAuth tokens, PATs, and SSH keys in your system keychain. One-click authentication for all providers.",
    icon: Lock,
  },
  {
    title: "Smart Commit Workflow",
    description: "Validate commits, generate messages with AI assistance, and maintain a clean history with our streamlined workflow.",
    icon: GitBranch,
  },
  {
    title: "Manual Push Control",
    description: "Complete control over your code. We never push automatically—you review and trigger every push operation manually.",
    icon: MousePointer2,
  },
  {
    title: "Repository Intelligence",
    description: "Monitor repository health, track activity timelines, and get insights into your branch status and monitoring.",
    icon: Zap,
  },
  {
    title: "Workflow Automation",
    description: "Run pre-push checks, trigger custom workflows, and monitor deployments directly from the application.",
    icon: Terminal,
  },
  {
    title: "AI-Powered Features",
    description: "Generate release notes, changelogs, and smart commit suggestions using our integrated AI repository assistant.",
    icon: Cpu,
  },
  {
    title: "Enterprise Ready",
    description: "Role-based access control, audit logs, and team management features designed for scale.",
    icon: Users,
  }
];

export default function Features() {
  return (
    <section id="features" className="bg-zinc-50 py-24 dark:bg-zinc-900/30">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Core Features</h2>
          <p className="mt-4 max-w-2xl text-3xl font-bold tracking-tight text-black dark:text-white sm:text-4xl">
            Everything you need to manage your Git workflow in one place.
          </p>
        </div>

        <div className="mt-20 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="group relative rounded-2xl border border-zinc-200 bg-white p-8 transition-all hover:border-black dark:border-zinc-800 dark:bg-black dark:hover:border-white"
            >
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-lg bg-zinc-100 text-black transition-colors group-hover:bg-black group-hover:text-white dark:bg-zinc-900 dark:text-white dark:group-hover:bg-white dark:group-hover:text-black">
                <feature.icon size={24} />
              </div>
              <h3 className="mt-6 text-xl font-bold text-black dark:text-white">{feature.title}</h3>
              <p className="mt-4 text-zinc-600 dark:text-zinc-400">
                {feature.description}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
