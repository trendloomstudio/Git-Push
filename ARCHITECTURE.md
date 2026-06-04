# Git Push Studio: Platform Architecture

Git Push Studio is evolving from a single-purpose Git GUI into a **Centralized Developer Operations Platform**. This document outlines the modular, extensible architecture designed to support this vision.

## Core Pillars

1.  **Repository Management:** Multi-account (GitHub, GitLab, Bitbucket), discovery, cloning, branch management, and health monitoring.
2.  **Deployment & CI/CD:** Real-time monitoring of pipelines (GitHub Actions, GitLab CI/CD, Vercel, Netlify, Railway, Render).
3.  **AI Assistance:** Context-aware commit message generation, PR summaries, code explanations, and repository insights (OpenAI, Anthropic).
4.  **Collaboration & Notifications:** Webhook and event-driven notifications to PM tools (Jira, ClickUp) and Comms (Slack, Discord, Teams).
5.  **Enterprise Readiness:** Audit logs, RBAC, organization management, and secure offline caching.

---

## Architecture Overview

The application utilizes a **Tauri (Rust) + React (TypeScript/Vite)** stack.

### 1. Data Layer (SQLite)
To support offline caching, multi-account workspaces, and robust local state, the application uses an embedded **SQLite database** (`rusqlite`).
*   `accounts`: Stores provider info (tokens are in the OS Keychain).
*   `repositories`: Offline cache of discovered and local repositories (metadata, health, groups).
*   `workspaces`: Supports multi-workspace layouts.
*   `activity_log`: Persistent local audit and activity logging.

### 2. Extensible Trait System
Integrations are strictly decoupled using Rust `async_trait`s.

#### `GitProvider`
Handles repository discovery, authentication, and source control operations.
*   *Implementations:* GitHub, GitLab, Bitbucket.

#### `CiCdProvider` (Future)
Handles deployment monitoring, build triggers, and pipeline health.
*   *Implementations:* Vercel, Netlify, GitHub Actions, GitLab CI/CD.

#### `AiProvider` (Future)
Handles context summarization and generative tasks.
*   *Implementations:* OpenAI, Anthropic, Local (Ollama/Llama.cpp).

#### `NotificationProvider` (Future)
Handles dispatching `IntegrationEvent`s to external channels.
*   *Implementations:* Slack, Discord, MS Teams.

### 3. System Integration
*   **Secure Credential Storage:** Native OS Keychain via the `keyring` crate.
*   **System Tray:** Background execution and quick actions.
*   **Global Hotkeys:** System-wide keyboard shortcuts for rapid deployment.
*   **File System:** Native drag-and-drop and editor launching (VS Code, Cursor, Windsurf, IntelliJ, Xcode).

---

## Future Extensibility

The `src-tauri/src/integrations` module acts as a plugin system. Adding a new provider (e.g., Jira for project management) requires:
1.  Defining the provider trait (if a new category) or implementing an existing trait.
2.  Registering the provider in the `invoke_handler` or event bus.
3.  Updating the React frontend UI to expose the provider settings.

No major refactoring of the core engine is required to support additional platforms.
