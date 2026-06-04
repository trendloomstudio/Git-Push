import { useState, useEffect, useRef } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { listen } from "@tauri-apps/api/event";
import "./App.css";

function App() {
  const [folder, setFolder] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("idle");
  const [logs, setLogs] = useState([]);
  
  // Git remote configuration states
  const [remoteUrl, setRemoteUrl] = useState("");
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [rememberToken, setRememberToken] = useState(true);
  const [isRemoteVerified, setIsRemoteVerified] = useState(false);
  const [isVerifyingRemote, setIsVerifyingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState("");
  const [savedRemoteUrl, setSavedRemoteUrl] = useState("");
  const [isNotGitRepo, setIsNotGitRepo] = useState(false);
  const [isInitializingGit, setIsInitializingGit] = useState(false);
  const [showPushConflict, setShowPushConflict] = useState(false);
  const [isPulling, setIsPulling] = useState(false);
  const [isForcePushing, setIsForcePushing] = useState(false);

  const consoleBodyRef = useRef(null);

  // Auto-scroll console to bottom when new logs arrive
  useEffect(() => {
    if (consoleBodyRef.current) {
      consoleBodyRef.current.scrollTop = consoleBodyRef.current.scrollHeight;
    }
  }, [logs]);

  // Listen for background Git progress logs from Tauri core
  useEffect(() => {
    const unlisten = listen("git-log", (event) => {
      const { step, output, success } = event.payload;
      setLogs((prev) => [...prev, { step, output, success }]);
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, []);

  const verifyRemoteAccessSilently = async (path, url, tok) => {
    setIsVerifyingRemote(true);
    setRemoteError("");
    try {
      await invoke("verify_remote_access", { 
        path, 
        url, 
        token: tok ? tok : null 
      });
      setIsRemoteVerified(true);
      setLogs((prev) => [
        ...prev, 
        { step: "Authentication", output: `✓ Git Remote auto-verified: ${url}`, success: true }
      ]);
    } catch (err) {
      setIsRemoteVerified(false);
      setRemoteError(String(err));
    } finally {
      setIsVerifyingRemote(false);
    }
  };

  const loadRepository = async (path) => {
    setFolder(path);
    setStatus("idle");
    setLogs([]);
    setRemoteUrl("");
    setSavedRemoteUrl("");
    setToken("");
    setRemoteError("");
    setIsRemoteVerified(false);
    setIsNotGitRepo(false);
    setShowPushConflict(false);

    try {
      // Validate local repository
      await invoke("validate_git_repo", { path });
      setLogs([{ step: "Validation", output: "✓ Valid Git repository", success: true }]);
      
      // Fetch current remote configured in the repo
      const currentRemote = await invoke("get_git_remote", { path });
      if (currentRemote) {
        setRemoteUrl(currentRemote);
        setSavedRemoteUrl(currentRemote);
      }

      // Retrieve remembered credentials for this specific repository path
      const savedToken = localStorage.getItem(`git_token_${path}`);
      const savedRemember = localStorage.getItem(`git_remember_token_${path}`) !== "false";
      
      setRememberToken(savedRemember);
      if (savedToken && savedRemember) {
        setToken(savedToken);
      }

      // Silent verification on load if remote is configured
      if (currentRemote) {
        const tokToVerify = (savedRemember && savedToken) ? savedToken : "";
        await verifyRemoteAccessSilently(path, currentRemote, tokToVerify);
      }
    } catch (err) {
      setLogs([{ step: "Validation", output: `✗ ${err}`, success: false }]);
      if (String(err) === "Not a Git repository") {
        setIsNotGitRepo(true);
      }
    }
  };

  const handleInitializeRepo = async () => {
    if (!folder) return;
    setIsInitializingGit(true);
    setLogs((prev) => [...prev, { step: "Init", output: "$ git init", success: true }]);
    try {
      await invoke("initialize_git_repo", { path: folder });
      setLogs((prev) => [
        ...prev,
        { step: "Init", output: "✓ Git repository initialized successfully", success: true }
      ]);
      setIsNotGitRepo(false);
      await loadRepository(folder);
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        { step: "Init", output: `✗ Failed to initialize Git repository: ${err}`, success: false }
      ]);
    } finally {
      setIsInitializingGit(false);
    }
  };

  const selectFolder = async () => {
    const selected = await open({ 
      directory: true, 
      multiple: false,
      defaultPath: folder || undefined
    });
    if (selected) {
      await loadRepository(selected);
    }
  };

  // Auto-detect project workspace folder on startup
  useEffect(() => {
    const initProjectDir = async () => {
      try {
        const projectDir = await invoke("get_project_dir");
        if (projectDir) {
          await loadRepository(projectDir);
        }
      } catch (err) {
        console.error("Failed to load project directory:", err);
      }
    };
    initProjectDir();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const verifyAndSaveRemote = async () => {
    if (!remoteUrl.trim()) {
      setRemoteError("Remote URL cannot be empty");
      return;
    }

    // Basic remote URL format check
    const isGitUrl = remoteUrl.startsWith("https://") || remoteUrl.startsWith("git@") || remoteUrl.startsWith("ssh://");
    if (!isGitUrl) {
      setRemoteError("Please enter a valid Git URL (starts with https://, git@, or ssh://)");
      return;
    }

    setIsVerifyingRemote(true);
    setRemoteError("");
    
    try {
      // 1. Verify remote access (credentials & URL validity)
      await invoke("verify_remote_access", { 
        path: folder, 
        url: remoteUrl, 
        token: token ? token : null 
      });

      // 2. If verified, save it to the repository's local git config
      await invoke("set_git_remote", { path: folder, url: remoteUrl });

      // 3. Save config values in local states
      setSavedRemoteUrl(remoteUrl);
      setIsRemoteVerified(true);
      setRemoteError("");

      // 4. Secure configuration persistence
      const tokenKey = `git_token_${folder}`;
      const rememberKey = `git_remember_token_${folder}`;
      const remoteKey = `git_remote_${folder}`;
      const verifiedKey = `git_verified_${folder}`;

      if (rememberToken && token) {
        localStorage.setItem(tokenKey, token);
      } else {
        localStorage.removeItem(tokenKey);
      }
      localStorage.setItem(rememberKey, rememberToken ? "true" : "false");
      localStorage.setItem(remoteKey, remoteUrl);
      localStorage.setItem(verifiedKey, "true");

      setLogs((prev) => [
        ...prev, 
        { step: "Authentication", output: `✓ Git Remote verified and saved: ${remoteUrl}`, success: true }
      ]);
    } catch (err) {
      setIsRemoteVerified(false);
      setRemoteError(String(err));
      setLogs((prev) => [
        ...prev, 
        { step: "Authentication", output: `✗ Verification failed: ${err}`, success: false }
      ]);
    } finally {
      setIsVerifyingRemote(false);
    }
  };

  const handlePush = async () => {
    if (!folder) {
      setLogs([{ step: "Error", output: "No folder selected", success: false }]);
      return;
    }
    if (!isRemoteVerified) {
      setLogs([{ step: "Error", output: "Remote connection not validated", success: false }]);
      return;
    }
    if (!message.trim()) {
      setLogs([{ step: "Error", output: "Commit message is empty", success: false }]);
      return;
    }

    setStatus("processing");
    setShowPushConflict(false);
    
    // Preserve local validation & auth logs, clear the rest
    const initialLogs = logs.filter(
      (l) => l.step === "Validation" || l.step === "Authentication"
    );
    setLogs(initialLogs);

    try {
      const results = await invoke("git_push", { 
        path: folder, 
        message, 
        token: token ? token : null,
        force: false
      });
      const allSuccess = results.every((r) => r.success);
      setStatus(allSuccess ? "success" : "failed");

      // Check for push conflict/non-fast-forward error
      const pushResult = results.find(r => r.step === "git push origin main");
      if (pushResult && !pushResult.success) {
        const output = pushResult.stdout || "";
        if (output.includes("non-fast-forward") || output.includes("Updates were rejected") || output.includes("behind its remote counterpart")) {
          setShowPushConflict(true);
        }
      }
    } catch (err) {
      setLogs((prev) => [...prev, { step: "Error", output: String(err), success: false }]);
      setStatus("failed");
    }
  };

  const handlePull = async () => {
    setIsPulling(true);
    setLogs((prev) => [...prev, { step: "git pull", output: "$ git pull origin main --allow-unrelated-histories --no-rebase", success: true }]);
    try {
      const output = await invoke("git_pull", { path: folder, token: token ? token : null });
      setLogs((prev) => [
        ...prev,
        { step: "git pull", output: `✓ Pull completed:\n${output}`, success: true }
      ]);
      setShowPushConflict(false);
      setStatus("idle");
    } catch (err) {
      setLogs((prev) => [
        ...prev,
        { step: "git pull", output: `✗ Pull failed: ${err}`, success: false }
      ]);
    } finally {
      setIsPulling(false);
    }
  };

  const handleForcePush = async () => {
    const confirmForce = window.confirm(
      "WARNING: A force push will overwrite the remote repository branch with your local changes. This is destructive and cannot be undone. Are you sure you want to proceed?"
    );
    if (!confirmForce) return;

    setIsForcePushing(true);
    setStatus("processing");
    const initialLogs = logs.filter(
      (l) => l.step === "Validation" || l.step === "Authentication"
    );
    setLogs(initialLogs);

    try {
      const results = await invoke("git_push", {
        path: folder,
        message,
        token: token ? token : null,
        force: true
      });
      const allSuccess = results.every((r) => r.success);
      setStatus(allSuccess ? "success" : "failed");
      if (allSuccess) {
        setShowPushConflict(false);
      }
    } catch (err) {
      setLogs((prev) => [...prev, { step: "Error", output: String(err), success: false }]);
      setStatus("failed");
    } finally {
      setIsForcePushing(false);
    }
  };

  const handleDisconnect = () => {
    setIsRemoteVerified(false);
    setSavedRemoteUrl("");
    setShowPushConflict(false);
    localStorage.setItem(`git_verified_${folder}`, "false");
  };

  const applyTag = (tag) => {
    const match = message.match(/^(?:feat|fix|docs|refactor|chore):\s*(.*)/i);
    const rest = match ? match[1] : message;
    setMessage(`${tag}: ${rest}`);
  };

  const getStepStatus = (stepKey) => {
    if (stepKey === "validate") {
      const log = logs.find((l) => l.step === "Validation");
      if (log) return log.success ? "completed" : "failed";
      return folder ? "running" : "pending";
    }

    if (stepKey === "authenticate") {
      if (isRemoteVerified) return "completed";
      if (isVerifyingRemote) return "running";
      if (remoteError) return "failed";
      
      const localValid = logs.find((l) => l.step === "Validation" && l.success);
      return localValid ? "running" : "pending";
    }

    if (stepKey === "add") {
      const log = logs.find((l) => l.step === "git add .");
      if (log) return log.success ? "completed" : "failed";
      if (status === "processing") return "running";
      return "pending";
    }

    if (stepKey === "commit") {
      const log = logs.find((l) => l.step === "git commit");
      if (log) return log.success ? "completed" : "failed";
      const addLog = logs.find((l) => l.step === "git add .");
      if (status === "processing" && addLog && addLog.success) return "running";
      return "pending";
    }

    if (stepKey === "push") {
      const log = logs.find((l) => l.step === "git push");
      if (log) return log.success ? "completed" : "failed";
      const commitLog = logs.find((l) => l.step === "git commit");
      if (status === "processing" && commitLog && commitLog.success) return "running";
      return "pending";
    }

    return "pending";
  };

  const getFolderName = (path) => {
    if (!path) return "";
    const parts = path.split(/[/\\]/);
    return parts[parts.length - 1] || path;
  };

  const folderName = getFolderName(folder);

  const getCharCounterClass = () => {
    if (message.length > 500) return "char-counter danger";
    if (message.length > 400) return "char-counter warning";
    return "char-counter";
  };

  const isPushDisabled = status === "processing" || !folder || !isRemoteVerified || !message.trim() || isPulling || isForcePushing;

  return (
    <div className="app-container">
      {/* Top Header Bar */}
      <header className="app-header">
        <div className="app-title-area">
          <h1>Push Studio</h1>
          <p>Seamlessly commit and push your project to GitHub</p>
        </div>
        <div className="app-status-badge">
          <span className={`status-dot ${status}`}></span>
          <span style={{ textTransform: "capitalize" }}>{status === "processing" ? "Syncing..." : status}</span>
        </div>
      </header>

      {/* Main Grid Layout */}
      <div className="app-layout">
        
        {/* Left Panel: Inputs & Configuration */}
        <section className="glass-panel">
          <div className="panel-header">
            <h2>Workspace Settings</h2>
            <p>Configure repository workspace and commit settings</p>
          </div>

          {/* Folder Selector */}
          <div className="form-section">
            <label>Repository Folder</label>
            <div className="folder-input-wrapper">
              <input
                type="text"
                className="folder-path-input"
                value={folder || "No workspace folder loaded"}
                readOnly
                placeholder="Click browse to select a Git workspace..."
              />
              <button className="btn-browse" onClick={selectFolder} disabled={status === "processing"}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                </svg>
                Browse
              </button>
            </div>
            {folder && (
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "4px", fontSize: "12px", color: "var(--text-muted)" }}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: "var(--accent-blue)" }}>
                  <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"></path>
                </svg>
                Active: <strong style={{ color: "var(--text-main)" }}>{folderName}</strong>
              </div>
            )}
            {folder && isNotGitRepo && (
              <div className="remote-status-banner unverified" style={{ marginTop: "12px", background: "var(--accent-red-bg)", color: "var(--accent-red)", borderColor: "var(--accent-red-border)", flexDirection: "column", alignItems: "flex-start", gap: "10px", padding: "12px" }}>
                <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                  <span style={{ fontWeight: 600 }}>Not a Git Repository</span>
                  <span style={{ fontSize: "12px", opacity: 0.9 }}>This directory needs to be initialized as a Git repository before configuring remotes or pushing.</span>
                </div>
                <button 
                  className={`btn-action-push ${isInitializingGit ? "processing" : ""}`}
                  style={{ padding: "8px 16px", fontSize: "12px", width: "auto", background: "linear-gradient(135deg, var(--accent-purple) 0%, #7c3aed 100%)", boxShadow: "0 4px 12px rgba(124, 58, 237, 0.2)" }}
                  onClick={handleInitializeRepo}
                  disabled={isInitializingGit}
                >
                  {isInitializingGit && <span className="spinner"></span>}
                  {isInitializingGit ? "Initializing..." : "Initialize Git Repository"}
                </button>
              </div>
            )}
          </div>

          {/* Remote & Authentication Step */}
          {folder && !isNotGitRepo && (
            <div className="form-section">
              <label>Git Remote & Authentication</label>
              
              {isRemoteVerified && savedRemoteUrl ? (
                /* Verified Remote Info Display */
                <div className="remote-info-display">
                  <div className="info-row">
                    <span className="info-label">Remote Origin</span>
                    <span className="info-value" title={savedRemoteUrl}>{savedRemoteUrl}</span>
                  </div>
                  <div className="info-row" style={{ marginTop: "4px" }}>
                    <span className="info-label">Status</span>
                    <span style={{ color: "var(--accent-green)", fontWeight: 600, display: "flex", alignItems: "center", gap: "4px" }}>
                      <span className="status-dot success" style={{ animation: "none" }}></span> Verified
                    </span>
                  </div>
                  <div className="info-row" style={{ marginTop: "4px" }}>
                    <span className="info-label">Auth Key</span>
                    <span style={{ color: "var(--text-muted)" }}>{token ? "Personal Access Token Active" : "Default SSH/Helper"}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "8px" }}>
                    <button className="btn-change-remote" onClick={handleDisconnect} disabled={status === "processing"}>
                      Disconnect / Edit Remote
                    </button>
                  </div>
                </div>
              ) : (
                /* Edit Mode: Configure Remote & Token */
                <div className="remote-settings-card">
                  {/* Remote URL Input */}
                  <div className="form-section" style={{ gap: "4px" }}>
                    <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>Remote git url (HTTPS or SSH)</span>
                    <input
                      type="text"
                      value={remoteUrl}
                      onChange={(e) => setRemoteUrl(e.target.value)}
                      placeholder="https://github.com/owner/repository.git"
                      disabled={isVerifyingRemote || status === "processing"}
                    />
                  </div>

                  {/* Optional Token input for HTTPS */}
                  {remoteUrl.startsWith("https://") && (
                    <div className="form-section" style={{ gap: "4px" }}>
                      <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>GitHub Personal Access Token (Optional for HTTPS)</span>
                      <div className="password-input-wrapper">
                        <input
                          type={showToken ? "text" : "password"}
                          value={token}
                          onChange={(e) => setToken(e.target.value)}
                          placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                          disabled={isVerifyingRemote || status === "processing"}
                        />
                        <button 
                          className="btn-toggle-visibility"
                          type="button"
                          onClick={() => setShowToken(!showToken)}
                        >
                          {showToken ? "Hide" : "Show"}
                        </button>
                      </div>
                      
                      {/* Remember Token Checkbox */}
                      <label className="checkbox-row">
                        <input
                          type="checkbox"
                          checked={rememberToken}
                          onChange={(e) => setRememberToken(e.target.checked)}
                          disabled={isVerifyingRemote || status === "processing"}
                        />
                        <span>Remember token securely for this repository</span>
                      </label>
                    </div>
                  )}

                  {/* Access Validation Feedback Banner */}
                  {remoteError && (
                    <div className="remote-status-banner unverified" style={{ background: "var(--accent-red-bg)", color: "var(--accent-red)", borderColor: "var(--accent-red-border)", flexDirection: "column", alignItems: "flex-start", gap: "4px" }}>
                      <span>✗ Remote access validation failed:</span>
                      <span style={{ fontSize: "11px", opacity: 0.9, fontWeight: "normal" }}>{remoteError}</span>
                    </div>
                  )}

                  {/* Verification action button */}
                  <button 
                    className={`btn-action-push ${isVerifyingRemote ? "processing" : ""}`}
                    style={{ padding: "10px", fontSize: "13px", background: "linear-gradient(135deg, var(--accent-purple) 0%, #7c3aed 100%)", boxShadow: "0 4px 12px rgba(124, 58, 237, 0.2)" }}
                    onClick={verifyAndSaveRemote}
                    disabled={isVerifyingRemote || !remoteUrl.trim() || status === "processing"}
                  >
                    {isVerifyingRemote && <span className="spinner"></span>}
                    {isVerifyingRemote ? "Verifying access..." : "Verify & Save Remote"}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Commit Message Box */}
          <div className="form-section">
            <div className="form-label-row">
              <label>Commit Message</label>
              <span className={getCharCounterClass()}>{message.length} / 500</span>
            </div>
            <textarea
              className="commit-textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Enter commit message... E.g., feat: added new dashboard charts"
              maxLength={600}
              disabled={status === "processing"}
            />
            {/* Quick Prefix Convention Tags */}
            <div className="quick-tags">
              <button className="tag-btn" onClick={() => applyTag("feat")} disabled={status === "processing"}>feat: 🚀</button>
              <button className="tag-btn" onClick={() => applyTag("fix")} disabled={status === "processing"}>fix: 🐛</button>
              <button className="tag-btn" onClick={() => applyTag("docs")} disabled={status === "processing"}>docs: 📝</button>
              <button className="tag-btn" onClick={() => applyTag("refactor")} disabled={status === "processing"}>refact: ⚡</button>
              <button className="tag-btn" onClick={() => applyTag("chore")} disabled={status === "processing"}>chore: 🔧</button>
            </div>
            {message.length > 50 && !message.includes("\n") && (
              <span style={{ fontSize: "11px", color: "var(--accent-purple)", marginTop: "4px" }}>
                Pro tip: Keep summary line &lt; 50 chars; add detail on a new line.
              </span>
            )}
          </div>

          {/* Conflict Resolution Options */}
          {showPushConflict && (
            <div className="remote-status-banner unverified" style={{ marginBottom: "16px", background: "var(--accent-red-bg)", color: "var(--accent-red)", borderColor: "var(--accent-red-border)", flexDirection: "column", alignItems: "flex-start", gap: "12px", padding: "16px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                <span style={{ fontWeight: 600 }}>Branch Behind Remote (Conflict)</span>
                <span style={{ fontSize: "12px", opacity: 0.9 }}>
                  The tip of your current branch is behind its remote counterpart. You must pull remote changes first or force push.
                </span>
              </div>
              <div style={{ display: "flex", gap: "10px", width: "100%" }}>
                <button
                  className={`btn-action-push ${isPulling ? "processing" : ""}`}
                  style={{ padding: "8px 16px", fontSize: "12px", background: "linear-gradient(135deg, var(--accent-blue) 0%, #2563eb 100%)", boxShadow: "none" }}
                  onClick={handlePull}
                  disabled={isPulling || isForcePushing}
                >
                  {isPulling && <span className="spinner"></span>}
                  {isPulling ? "Pulling..." : "Pull & Merge"}
                </button>
                <button
                  className={`btn-action-push ${isForcePushing ? "processing" : ""}`}
                  style={{ padding: "8px 16px", fontSize: "12px", background: "linear-gradient(135deg, var(--accent-purple) 0%, #7c3aed 100%)", boxShadow: "none" }}
                  onClick={handleForcePush}
                  disabled={isPulling || isForcePushing}
                >
                  {isForcePushing && <span className="spinner"></span>}
                  {isForcePushing ? "Force Pushing..." : "Force Push"}
                </button>
                <button
                  className="btn-change-remote"
                  style={{ padding: "8px 16px", border: "1px solid var(--panel-border)" }}
                  onClick={() => setShowPushConflict(false)}
                  disabled={isPulling || isForcePushing}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Primary Action Button */}
          <button
            className={`btn-action-push ${status}`}
            onClick={handlePush}
            disabled={isPushDisabled}
          >
            {status === "processing" && <span className="spinner"></span>}
            {status === "processing" && "Running Pipeline..."}
            {status === "idle" && "Push to GitHub"}
            {status === "success" && "✓ Push Successful"}
            {status === "failed" && "✗ Pipeline Failed - Try Again"}
          </button>
        </section>

        {/* Right Panel: Checklist & Terminal Output */}
        <section className="glass-panel">
          <div className="panel-header">
            <h2>Pipeline Execution</h2>
            <p>Monitor git staging, commit, and push steps live</p>
          </div>

          {/* Visual Checklist */}
          <div className="checklist-container">
            <div className="checklist-title">Pipeline Status</div>
            
            {/* Step 1: Validate */}
            <div className={`step-item ${getStepStatus("validate")}`}>
              <div className="step-info">
                <span className="step-number">1</span>
                <span className="step-name">Validate Repository</span>
              </div>
              <span className={`step-badge ${getStepStatus("validate")}`}>{getStepStatus("validate")}</span>
            </div>

            {/* Step 2: Authenticate */}
            <div className={`step-item ${getStepStatus("authenticate")}`}>
              <div className="step-info">
                <span className="step-number">2</span>
                <span className="step-name">Verify Git Remote Access</span>
              </div>
              <span className={`step-badge ${getStepStatus("authenticate")}`}>{getStepStatus("authenticate")}</span>
            </div>

            {/* Step 3: Add */}
            <div className={`step-item ${getStepStatus("add")}`}>
              <div className="step-info">
                <span className="step-number">3</span>
                <span className="step-name">Stage Changes (git add)</span>
              </div>
              <span className={`step-badge ${getStepStatus("add")}`}>{getStepStatus("add")}</span>
            </div>

            {/* Step 4: Commit */}
            <div className={`step-item ${getStepStatus("commit")}`}>
              <div className="step-info">
                <span className="step-number">4</span>
                <span className="step-name">Commit Changes (git commit)</span>
              </div>
              <span className={`step-badge ${getStepStatus("commit")}`}>{getStepStatus("commit")}</span>
            </div>

            {/* Step 5: Push */}
            <div className={`step-item ${getStepStatus("push")}`}>
              <div className="step-info">
                <span className="step-number">5</span>
                <span className="step-name">Push origin main</span>
              </div>
              <span className={`step-badge ${getStepStatus("push")}`}>{getStepStatus("push")}</span>
            </div>
          </div>

          {/* Sleek Console Terminal */}
          <div className="console-wrapper">
            <div className="console-header">
              <div className="console-title">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: "4px" }}>
                  <polyline points="4 17 10 11 4 5"></polyline>
                  <line x1="12" y1="19" x2="20" y2="19"></line>
                </svg>
                terminal.output
              </div>
              <div className="console-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
            <div className="console-body" ref={consoleBodyRef}>
              {logs.length === 0 ? (
                <div className="console-welcome">
                  [Push Studio Console v1.0.0]
                  <br />
                  Initialize by selecting a workspace folder above.
                </div>
              ) : (
                logs.flatMap((log, i) => {
                  const renderedLines = [];
                  // Print command log line
                  if (log.step) {
                    renderedLines.push(
                      <div key={`cmd-${i}`} className="console-log command-type">
                        <span className="log-number">{(renderedLines.length + 1).toString().padStart(2, "0")}</span>
                        <span className="log-text">$ {log.step}</span>
                      </div>
                    );
                  }
                  // Print output log line(s)
                  if (log.output && log.output.trim()) {
                    const lines = log.output.split("\n");
                    lines.forEach((line, j) => {
                      renderedLines.push(
                        <div key={`out-${i}-${j}`} className={`console-log ${log.success ? "success" : "error"}`}>
                          <span className="log-number">{(renderedLines.length + 1).toString().padStart(2, "0")}</span>
                          <span className="log-text">{line}</span>
                        </div>
                      );
                    });
                  }
                  return renderedLines;
                })
              )}
            </div>
          </div>
        </section>

      </div>
    </div>
  );
}

export default App;
