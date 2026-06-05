"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Plus, Minus } from "lucide-react";
import { useState } from "react";

const faqs = [
  {
    question: "Which Git providers are supported?",
    answer: "Git Push Studio currently supports GitHub, GitLab, and Bitbucket. We are working on adding support for Azure DevOps and self-hosted Git solutions in future updates."
  },
  {
    question: "Is my authentication data secure?",
    answer: "Yes. Git Push Studio uses your operating system's native keychain (macOS Keychain, Windows Credential Manager) to store OAuth tokens and SSH keys. We never send your credentials to our servers."
  },
  {
    question: "Does the app automatically push my code?",
    answer: "No. We believe in complete developer control. Git Push Studio will never automatically push code. Every push operation must be manually triggered by the user after reviewing changes."
  },
  {
    question: "Is there support for multiple accounts?",
    answer: "Absolutely. You can connect multiple accounts from the same or different providers and switch between them seamlessly without having to re-authenticate."
  },
  {
    question: "What platforms are supported?",
    answer: "Git Push Studio is available for macOS (Intel and Apple Silicon) and Windows. A Linux version is currently in development."
  },
  {
    question: "Is there an enterprise version?",
    answer: "Yes, we offer an enterprise version with advanced team management, audit logs, role-based access control, and dedicated support. Contact our sales team for more information."
  }
];

function FAQItem({ question, answer }: { question: string, answer: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border-b border-zinc-200 dark:border-zinc-800">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between py-6 text-left"
      >
        <span className="text-lg font-medium text-black dark:text-white">{question}</span>
        {isOpen ? <Minus size={20} /> : <Plus size={20} />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <p className="pb-6 text-zinc-600 dark:text-zinc-400">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function FAQ() {
  return (
    <section id="faq" className="py-24 bg-zinc-50 dark:bg-zinc-900/30">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center mb-16">
          <h2 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Support</h2>
          <p className="mt-4 text-3xl font-bold tracking-tight text-black dark:text-white sm:text-4xl">
            Frequently Asked Questions
          </p>
        </div>

        <div className="mt-8">
          {faqs.map((faq) => (
            <FAQItem key={faq.question} {...faq} />
          ))}
        </div>
      </div>
    </section>
  );
}
