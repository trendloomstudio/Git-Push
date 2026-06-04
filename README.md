# Git Push Studio

A modern desktop application that simplifies Git repository management and deployment workflows through a clean graphical interface.

Developed by Trendloom Studio.

---

## Overview

Git Push Studio eliminates the need for repetitive terminal-based Git commands by providing a secure and intuitive desktop experience for repository management, authentication, commits, and code deployment.

Designed for developers, freelancers, agencies, startups, and software teams, the application transforms everyday Git operations into a streamlined one-click workflow.

---

## Integrations

Git Push Studio is designed to integrate with a wide range of developer tools and platforms.

See the full [Integration List](INTEGRATIONS.md) for planned and supported integrations, including:
* **Git Providers:** GitHub, GitLab, Bitbucket
* **Authentication:** OAuth 2.0, SSH, Secure Credential Storage
* **Developer Tools:** VS Code, Cursor, Windsurf
* **Cloud Platforms:** Vercel, Netlify, AWS
* **Communication:** Slack, Discord

---

## Features

### Repository Management

* Select and manage local Git repositories
* Automatic repository validation
* Repository status monitoring
* Multi-repository support

### Remote Repository Configuration

* Connect GitHub repositories
* Configure Git remotes
* Verify repository access
* Manage repository connections

### Authentication

* Personal Access Token (PAT) support
* SSH authentication support
* Existing Git credential support
* Secure credential storage

### Commit Management

* Custom commit messages
* Commit validation
* Commit history review
* Change tracking

### One-Click Git Workflow

Automatically executes:

```bash
git add .
git commit -m "your message"
git push origin main
```

### Branch Management

* View current branch
* Switch branches
* Create branches
* Delete branches
* Pull latest changes

### Activity Console

* Real-time logs
* Success notifications
* Error reporting
* Deployment status tracking

---

## Git Account Integration

### Overview

Git Push Studio allows users to sign in with their Git provider account and automatically discover repositories associated with their account.

Users can manage repositories without manually entering repository URLs or local paths.

### Supported Providers

- GitHub
- GitLab
- Bitbucket

*Future Support:*
- Azure DevOps
- Self-Hosted Git Servers

### Authentication Methods

#### GitHub OAuth Login
Users can securely sign in using their GitHub account.
- Authenticate via GitHub OAuth
- Retrieve user profile information
- Access authorized repositories
- Manage repository permissions

#### Personal Access Token (PAT)
Users may alternatively authenticate using a Personal Access Token.
- Repository access
- Private repository access
- Organization repository support

#### SSH Authentication
Advanced users may authenticate using SSH keys.
- Secure repository communication
- Existing SSH key support
- Custom SSH configuration

### User Dashboard

After successful login, users are redirected to a centralized dashboard.

Dashboard Information:
- User Profile
- Connected Provider
- Total Repositories
- Recent Repositories
- Repository Activity

### Repository Discovery

Git Push Studio automatically retrieves repositories associated with the authenticated account.

Repository Information:
- Repository Name
- Owner
- Visibility Status
- Default Branch
- Last Updated Date
- Clone URL
- Repository Size

Users can:
- Search repositories
- Filter repositories
- Sort repositories
- Pin favorite repositories

### Repository Cloning

Users can clone repositories directly from the application.

Workflow:
1. Login to Git Provider
2. Select Repository
3. Choose Local Directory
4. Clone Repository

Supported Clone Types:
- HTTPS
- SSH

### Repository Tracking

Git Push Studio continuously tracks connected repositories.

Monitored Information:
- Uncommitted Changes
- Pending Commits
- Current Branch
- Remote Status
- Last Push Activity
- Sync Status

### Multi-Repository Workspace

Users can manage multiple repositories from a single workspace.

Capabilities:
- View all repositories
- Switch repositories instantly
- Batch repository management
- Workspace organization

### Activity Timeline

The application maintains repository activity history.

Tracked Activities:
- Repository Cloned
- Commit Created
- Push Completed
- Branch Switched
- Authentication Events

### Notifications

Users receive notifications for:
- Successful Pushes
- Failed Pushes
- Authentication Expiry
- Repository Access Changes
- Available Updates

### Enterprise Features (Future)

- Team Management
- Organization Repository Access
- Repository Analytics
- Contributor Tracking
- Deployment Monitoring
- GitHub Actions Integration

### Updated User Flow

1. Launch Git Push Studio
2. Sign In with GitHub/GitLab
3. Authorize Account Access
4. Browse Repositories
5. Clone or Select Repository
6. Make Changes
7. Enter Commit Message
8. Push Changes
9. Monitor Repository Activity

---

## Technology Stack

### Frontend

* React
* TypeScript
* Tailwind CSS

### Backend

* Tauri
* Rust

### Security

* Native OS Keychain Integration
* Secure Credential Storage
* Input Validation
* Command Sanitization

---

## Supported Platforms

| Platform | Status |
| :--- | :--- |
| macOS | Supported |
| Windows 10 | Supported |
| Windows 11 | Supported |
| Linux | Planned |

---

## Installation

### Prerequisites

* Git Installed
* GitHub Account
* Internet Connection

### Development Setup

Clone the repository:

```bash
git clone <repository-url>
```

Navigate to the project directory:

```bash
cd git-push-studio
```

Install dependencies:

```bash
npm install
```

Run development environment:

```bash
npm run tauri dev
```

Build production application:

```bash
npm run tauri build
```

---

## Workflow

1. Launch Git Push Studio
2. Select a Git repository
3. Configure repository authentication
4. Enter a commit message
5. Click Push to Repository
6. Monitor execution logs
7. Review deployment status

---

## Security

Git Push Studio follows secure authentication and credential management practices.

Credentials are stored using:

* macOS Keychain
* Windows Credential Manager
* Linux Secret Service

Sensitive authentication data is never stored in plain text.

---

## Roadmap

### Version 1.0

* **Core:** Repository Management, Commit Management, Branch Operations, One-Click Deployment.
* **Integrations:**
    * Git Providers: GitHub, GitLab, Bitbucket support.
    * Authentication: OAuth 2.0 and Secure Credential Storage.
    * IDEs: "Open in VS Code" and Cursor support.
    * Notifications: Slack and Discord alerts.
    * Cloud: Vercel and Netlify deployment monitoring.
    * Reliability: Sentry error monitoring.

### Version 2.0

* **AI:** AI Commit Message Generator (OpenAI/Claude), Commit Summaries.
* **Dashboard:** Multi-Repository View, Deployment History, Repository Analytics.
* **Source Control:** Git LFS support, Submodule management.

### Version 3.0

* **Enterprise:** Pull Request Management, GitHub Actions Monitoring, Team Collaboration Tools.
* **Cloud:** AWS, Google Cloud, and Azure DevOps integrations.


---

## Contributing

This project is proprietary software owned by Trendloom Studio.

External contributions require prior approval.

---

## License

Proprietary Software

Copyright © 2026 Trendloom Studio.

All rights reserved.

Unauthorized copying, modification, distribution, reverse engineering, or commercial use of this software is prohibited without written permission from Trendloom Studio.

---

## Technical Support

**Trendloom Studio**

* Lead Developer: Ajit Waghare
* Email: ajit@trendloom.in
* Website: [https://trendloom.in](https://trendloom.in)
* Support: +91 8108046050

---

## Product Information

* **Product Name**: Git Push Studio
* **Category**: Developer Productivity Tool
* **Platform**: Desktop Application
* **Tagline**: One Click. Commit. Push.
