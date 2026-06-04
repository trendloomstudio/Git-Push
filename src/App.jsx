import { useState, useEffect, useRef, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { listen } from "@tauri-apps/api/event";
import "./App.css";

// ─── Icons ────────────────────────────────────────────────────────────────
const Icon = {
  logo: (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/>
    </svg>
  ),
  deploy: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/>
    </svg>
  ),
  branch: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/>
      <path d="M18 9a9 9 0 0 1-9 9"/>
    </svg>
  ),
  repos: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
    </svg>
  ),
  console: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>
    </svg>
  ),
  info: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
    </svg>
  ),
  mail: (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
      <polyline points="22,6 12,13 2,6"/>
    </svg>
  ),
  folder: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>
    </svg>
  ),
  check: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  plus: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
    </svg>
  ),
  trash: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/>
    </svg>
  ),
  edit: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>
  ),
  refresh: (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
    </svg>
  ),
  download: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
    </svg>
  ),
};

// ─── Helpers ──────────────────────────────────────────────────────────────
const getFolderName = (path) => {
  if (!path) return "";
  const parts = path.split(/[/\\]/);
  return parts[parts.length - 1] || path;
};

// ─── Deploy View ──────────────────────────────────────────────────────────
function DeployView({ repo, logs, onLog }) {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState("idle");
  const [remoteUrl, setRemoteUrl] = useState("");
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [rememberToken, setRememberToken] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [savedRemote, setSavedRemote] = useState("");
  const [repoStatus, setRepoStatus] = useState(null);
  const consoleRef = useRef(null);

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [logs]);

  const loadRepo = useCallback(async () => {
    if (!repo) return;
    setStatus("idle");
    setIsVerified(false);
    setVerifyError("");
    try {
      await invoke("validate_git_repo", { path: repo });
      onLog({ step: "Validation", output: "✓ Valid Git repository", success: true });

      const remote = await invoke("get_git_remote", { path: repo });
      if (remote) { setRemoteUrl(remote); setSavedRemote(remote); }

      const status = await invoke("get_repo_status", { path: repo });
      setRepoStatus(status);

      const savedToken = localStorage.getItem(`git_token_${repo}`);
      const savedRemember = localStorage.getItem(`git_remember_token_${repo}`) !== "false";
      setRememberToken(savedRemember);
      if (savedToken && savedRemember) setToken(savedToken);

      if (remote) {
        const tok = (savedRemember && savedToken) ? savedToken : "";
        setIsVerifying(true);
        try {
          await invoke("verify_remote_access", { path: repo, url: remote, token: tok || null });
          setIsVerified(true);
          onLog({ step: "Authentication", output: `✓ Remote verified: ${remote}`, success: true });
        } catch (e) {
          setVerifyError(String(e));
        } finally {
          setIsVerifying(false);
        }
      }
    } catch (e) {
      onLog({ step: "Validation", output: `✗ ${e}`, success: false });
    }
  }, [repo, onLog]);

  useEffect(() => { loadRepo(); }, [loadRepo]);

  const verifyAndSave = async () => {
    if (!remoteUrl.trim()) { setVerifyError("Remote URL cannot be empty"); return; }
    setIsVerifying(true);
    setVerifyError("");
    try {
      await invoke("verify_remote_access", { path: repo, url: remoteUrl, token: token || null });
      await invoke("set_git_remote", { path: repo, url: remoteUrl });
      setSavedRemote(remoteUrl);
      setIsVerified(true);
      if (rememberToken && token) localStorage.setItem(`git_token_${repo}`, token);
      else localStorage.removeItem(`git_token_${repo}`);
      localStorage.setItem(`git_remember_token_${repo}`, rememberToken ? "true" : "false");
      onLog({ step: "Authentication", output: `✓ Remote verified: ${remoteUrl}`, success: true });
    } catch (e) {
      setIsVerified(false);
      setVerifyError(String(e));
    } finally {
      setIsVerifying(false);
    }
  };

  const handlePush = async () => {
    if (!repo || !isVerified || !message.trim()) return;
    setStatus("processing");
    try {
      const results = await invoke("git_push", { path: repo, message, token: token || null });
      const allOk = results.every(r => r.success);
      setStatus(allOk ? "success" : "failed");
      if (allOk) {
        const s = await invoke("get_repo_status", { path: repo });
        setRepoStatus(s);
      }
    } catch (e) {
      onLog({ step: "Error", output: String(e), success: false });
      setStatus("failed");
    }
  };

  const applyTag = (tag) => {
    const match = message.match(/^(?:feat|fix|docs|refactor|chore):\s*(.*)/i);
    setMessage(`${tag}: ${match ? match[1] : message}`);
  };

  const getStepStatus = (key) => {
    if (key === "validate") {
      const l = logs.find(l => l.step === "Validation");
      return l ? (l.success ? "completed" : "failed") : (repo ? "running" : "pending");
    }
    if (key === "authenticate") {
      if (isVerified) return "completed";
      if (isVerifying) return "running";
      if (verifyError) return "failed";
      return logs.find(l => l.step === "Validation" && l.success) ? "running" : "pending";
    }
    if (key === "add") {
      const l = logs.find(l => l.step === "git add .");
      if (l) return l.success ? "completed" : "failed";
      return status === "processing" ? "running" : "pending";
    }
    if (key === "commit") {
      const l = logs.find(l => l.step === "git commit");
      if (l) return l.success ? "completed" : "failed";
      return status === "processing" && logs.find(l => l.step === "git add ." && l.success) ? "running" : "pending";
    }
    if (key === "push") {
      const l = logs.find(l => l.step === "git push");
      if (l) return l.success ? "completed" : "failed";
      return status === "processing" && logs.find(l => l.step === "git commit" && l.success) ? "running" : "pending";
    }
    return "pending";
  };

  const isPushDisabled = status === "processing" || !repo || !isVerified || !message.trim();

  return (
    <div className="view-layout">
      {/* Left: Config */}
      <section className="panel">
        <div className="panel-header">
          <h2>Deploy</h2>
          <p>Stage, commit, and push to remote</p>
        </div>

        {/* Repo Status */}
        {repoStatus && (
          <div className="status-chips">
            <span className="chip chip-branch">{repoStatus.branch}</span>
            {repoStatus.ahead > 0 && <span className="chip chip-info">↑ {repoStatus.ahead} ahead</span>}
            {repoStatus.behind > 0 && <span className="chip chip-warn">↓ {repoStatus.behind} behind</span>}
            {repoStatus.staged > 0 && <span className="chip chip-info">{repoStatus.staged} staged</span>}
            {repoStatus.unstaged > 0 && <span className="chip chip-warn">{repoStatus.unstaged} modified</span>}
            {repoStatus.untracked > 0 && <span className="chip chip-mute">{repoStatus.untracked} untracked</span>}
            {repoStatus.clean && <span className="chip chip-ok">Clean</span>}
          </div>
        )}

        {/* Remote Auth */}
        {repo && (
          <div className="form-section">
            <label className="form-label">Remote & Authentication</label>
            {isVerified && savedRemote ? (
              <div className="verified-remote">
                <div className="verified-row">
                  <span className="vr-label">Origin</span>
                  <span className="vr-value" title={savedRemote}>{savedRemote}</span>
                </div>
                <div className="verified-row">
                  <span className="vr-label">Status</span>
                  <span className="vr-status ok">{Icon.check} Verified</span>
                </div>
                <button className="btn-link-danger" onClick={() => { setIsVerified(false); setSavedRemote(""); }}>
                  Disconnect
                </button>
              </div>
            ) : (
              <div className="auth-card">
                <input
                  type="text"
                  value={remoteUrl}
                  onChange={e => setRemoteUrl(e.target.value)}
                  placeholder="https://github.com/owner/repo.git"
                  disabled={isVerifying}
                />
                {remoteUrl.startsWith("https://") && (
                  <>
                    <div className="password-row">
                      <input
                        type={showToken ? "text" : "password"}
                        value={token}
                        onChange={e => setToken(e.target.value)}
                        placeholder="Personal Access Token (optional)"
                        disabled={isVerifying}
                      />
                      <button className="btn-toggle" onClick={() => setShowToken(!showToken)}>
                        {showToken ? "Hide" : "Show"}
                      </button>
                    </div>
                    <label className="checkbox-row">
                      <input type="checkbox" checked={rememberToken} onChange={e => setRememberToken(e.target.checked)} />
                      <span>Remember token for this repo</span>
                    </label>
                  </>
                )}
                {verifyError && <div className="error-banner">{verifyError}</div>}
                <button className="btn-verify" onClick={verifyAndSave} disabled={isVerifying || !remoteUrl.trim()}>
                  {isVerifying ? <><span className="spinner" /> Verifying…</> : "Verify & Save Remote"}
                </button>
              </div>
            )}
          </div>
        )}

        {/* Commit Message */}
        <div className="form-section">
          <div className="form-label-row">
            <label className="form-label">Commit Message</label>
            <span className={`char-count ${message.length > 400 ? "warn" : message.length > 490 ? "danger" : ""}`}>
              {message.length}/500
            </span>
          </div>
          <textarea
            className="commit-textarea"
            value={message}
            onChange={e => setMessage(e.target.value)}
            placeholder="feat: describe your changes…"
            maxLength={500}
            disabled={status === "processing"}
          />
          <div className="quick-tags">
            {["feat", "fix", "docs", "refactor", "chore"].map(t => (
              <button key={t} className="tag-btn" onClick={() => applyTag(t)} disabled={status === "processing"}>
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* Deploy Button */}
        <button className={`btn-deploy ${status}`} onClick={handlePush} disabled={isPushDisabled}>
          {status === "processing" && <span className="spinner" />}
          {status === "processing" && "Deploying…"}
          {status === "idle" && "Deploy → Push to Remote"}
          {status === "success" && "✓ Deployed Successfully"}
          {status === "failed" && "✗ Deploy Failed — Retry"}
        </button>
      </section>

      {/* Right: Pipeline + Console */}
      <section className="panel">
        <div className="panel-header">
          <h2>Pipeline</h2>
          <p>Execution monitor</p>
        </div>

        <div className="pipeline-steps">
          {[
            { key: "validate", label: "Validate Repository" },
            { key: "authenticate", label: "Verify Remote Access" },
            { key: "add", label: "Stage Changes" },
            { key: "commit", label: "Commit Changes" },
            { key: "push", label: "Push to Remote" },
          ].map((step, i) => {
            const s = getStepStatus(step.key);
            return (
              <div key={step.key} className={`pipeline-step ${s}`}>
                <div className="step-left">
                  <span className="step-num">{i + 1}</span>
                  <span className="step-label">{step.label}</span>
                </div>
                <span className={`step-badge ${s}`}>{s}</span>
              </div>
            );
          })}
        </div>

        <div className="console-box">
          <div className="console-bar">
            <div className="console-dots"><span /><span /><span /></div>
            <span className="console-title-text">terminal.output</span>
          </div>
          <div className="console-body" ref={consoleRef}>
            {logs.length === 0 ? (
              <span className="console-empty">Select a repository to begin.</span>
            ) : logs.flatMap((log, i) => {
              const lines = [];
              if (log.step) lines.push(
                <div key={`cmd-${i}`} className="log-line cmd">
                  <span className="log-n">{(i * 2 + 1).toString().padStart(2, "0")}</span>
                  <span>$ {log.step}</span>
                </div>
              );
              if (log.output?.trim()) log.output.split("\n").filter(Boolean).forEach((l, j) => lines.push(
                <div key={`out-${i}-${j}`} className={`log-line ${log.success ? "ok" : "err"}`}>
                  <span className="log-n">{(i * 2 + 2).toString().padStart(2, "0")}</span>
                  <span>{l}</span>
                </div>
              ));
              return lines;
            })}
          </div>
        </div>
      </section>
    </div>
  );
}

// ─── Branches View ────────────────────────────────────────────────────────
function BranchesView({ repo, onLog }) {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newBranch, setNewBranch] = useState("");
  const [renaming, setRenaming] = useState(null); // { name, value }
  const [currentBranch, setCurrentBranch] = useState("");
  const [busyBranch, setBusyBranch] = useState("");

  const load = useCallback(async () => {
    if (!repo) return;
    setLoading(true);
    try {
      const list = await invoke("list_branches", { path: repo });
      setBranches(list);
      setCurrentBranch(list.find(b => b.current)?.name || "");
    } catch (e) {
      onLog({ step: "Branches", output: String(e), success: false });
    } finally {
      setLoading(false);
    }
  }, [repo, onLog]);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    const name = newBranch.trim();
    if (!name) return;
    setBusyBranch(name);
    try {
      await invoke("create_branch", { path: repo, name });
      onLog({ step: "Branch", output: `✓ Created and switched to branch: ${name}`, success: true });
      setNewBranch("");
      await load();
    } catch (e) {
      onLog({ step: "Branch", output: String(e), success: false });
    } finally { setBusyBranch(""); }
  };

  const switchTo = async (name) => {
    if (name === currentBranch) return;
    setBusyBranch(name);
    try {
      await invoke("switch_branch", { path: repo, name });
      onLog({ step: "Branch", output: `✓ Switched to: ${name}`, success: true });
      await load();
    } catch (e) {
      onLog({ step: "Branch", output: String(e), success: false });
    } finally { setBusyBranch(""); }
  };

  const saveRename = async () => {
    if (!renaming || !renaming.value.trim()) return;
    try {
      await invoke("rename_branch", { path: repo, oldName: renaming.name, newName: renaming.value.trim() });
      onLog({ step: "Branch", output: `✓ Renamed: ${renaming.name} → ${renaming.value.trim()}`, success: true });
      setRenaming(null);
      await load();
    } catch (e) {
      onLog({ step: "Branch", output: String(e), success: false });
    }
  };

  const remove = async (name) => {
    if (!window.confirm(`Delete branch "${name}"?`)) return;
    setBusyBranch(name);
    try {
      await invoke("delete_branch", { path: repo, name, force: false });
      onLog({ step: "Branch", output: `✓ Deleted: ${name}`, success: true });
      await load();
    } catch (e) {
      onLog({ step: "Branch", output: String(e), success: false });
    } finally { setBusyBranch(""); }
  };

  const fetch = async () => {
    try {
      const out = await invoke("fetch_remote", { path: repo });
      onLog({ step: "git fetch", output: out || "✓ Fetched all remotes", success: true });
      await load();
    } catch (e) {
      onLog({ step: "git fetch", output: String(e), success: false });
    }
  };

  const pull = async () => {
    try {
      const out = await invoke("pull_branch", { path: repo });
      onLog({ step: "git pull", output: out || "✓ Pulled latest changes", success: true });
      await load();
    } catch (e) {
      onLog({ step: "git pull", output: String(e), success: false });
    }
  };

  if (!repo) return <div className="empty-state">Select a repository to manage branches.</div>;

  return (
    <div className="branches-view">
      <div className="branches-header">
        <div>
          <h2>Branch Management</h2>
          <p>{branches.filter(b => !b.remote).length} local · {branches.filter(b => b.remote).length} remote</p>
        </div>
        <div className="branches-actions">
          <button className="btn-sm" onClick={pull}>{Icon.download} Pull</button>
          <button className="btn-sm" onClick={fetch}>{Icon.refresh} Fetch</button>
          <button className="btn-sm" onClick={load} disabled={loading}>{Icon.refresh} Refresh</button>
        </div>
      </div>

      {/* Create branch */}
      <div className="new-branch-row">
        <input
          type="text"
          value={newBranch}
          onChange={e => setNewBranch(e.target.value)}
          placeholder="new-branch-name"
          onKeyDown={e => e.key === "Enter" && create()}
        />
        <button className="btn-create" onClick={create} disabled={!newBranch.trim() || !!busyBranch}>
          {Icon.plus} Create & Switch
        </button>
      </div>

      {/* Branch list */}
      <div className="branch-list">
        {loading && <div className="branch-loading">Loading branches…</div>}
        {!loading && branches.filter(b => !b.remote).map(b => (
          <div key={b.name} className={`branch-item ${b.current ? "active" : ""}`}>
            {renaming?.name === b.name ? (
              <input
                className="rename-input"
                value={renaming.value}
                onChange={e => setRenaming({ ...renaming, value: e.target.value })}
                onKeyDown={e => { if (e.key === "Enter") saveRename(); if (e.key === "Escape") setRenaming(null); }}
                autoFocus
              />
            ) : (
              <div className="branch-name-row">
                {b.current && <span className="branch-current-dot" />}
                <span className="branch-name">{b.name}</span>
                {b.current && <span className="badge-current">current</span>}
              </div>
            )}
            <div className="branch-btns">
              {!b.current && (
                <button className="btn-icon" title="Switch" onClick={() => switchTo(b.name)} disabled={!!busyBranch}>
                  {busyBranch === b.name ? <span className="spinner-sm" /> : Icon.branch}
                </button>
              )}
              {renaming?.name === b.name ? (
                <button className="btn-icon ok" title="Save" onClick={saveRename}>{Icon.check}</button>
              ) : (
                <button className="btn-icon" title="Rename" onClick={() => setRenaming({ name: b.name, value: b.name })}>
                  {Icon.edit}
                </button>
              )}
              {!b.current && (
                <button className="btn-icon danger" title="Delete" onClick={() => remove(b.name)}>
                  {Icon.trash}
                </button>
              )}
            </div>
          </div>
        ))}

        {branches.filter(b => b.remote).length > 0 && (
          <>
            <div className="branch-section-label">Remote Branches</div>
            {branches.filter(b => b.remote).map(b => (
              <div key={`remote-${b.name}`} className="branch-item remote">
                <div className="branch-name-row">
                  <span className="branch-name">{b.name}</span>
                  <span className="badge-remote">remote</span>
                </div>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

// ─── Repos View ───────────────────────────────────────────────────────────
function ReposView({ repo, recentRepos, onSelectRepo, onLog }) {
  const [repoInfos, setRepoInfos] = useState({});

  useEffect(() => {
    recentRepos.forEach(async (path) => {
      try {
        const info = await invoke("get_repo_info", { path });
        const status = await invoke("get_repo_status", { path });
        setRepoInfos(prev => ({ ...prev, [path]: { ...info, status } }));
      } catch (_) {}
    });
  }, [recentRepos]);

  return (
    <div className="repos-view">
      <div className="repos-header">
        <h2>Repositories</h2>
        <p>{recentRepos.length} recent</p>
      </div>
      {recentRepos.length === 0 && (
        <div className="empty-state">No recent repositories. Open a folder to get started.</div>
      )}
      <div className="repo-list">
        {recentRepos.map(path => {
          const info = repoInfos[path];
          const isActive = path === repo;
          return (
            <div
              key={path}
              className={`repo-card ${isActive ? "active" : ""}`}
              onClick={() => onSelectRepo(path)}
            >
              <div className="repo-card-left">
                <span className="repo-icon">{Icon.repos}</span>
                <div className="repo-card-info">
                  <span className="repo-card-name">{getFolderName(path)}</span>
                  <span className="repo-card-path">{path}</span>
                </div>
              </div>
              <div className="repo-card-right">
                {info && (
                  <>
                    <span className="chip chip-branch">{info.branch}</span>
                    {info.status && !info.status.clean && <span className="chip chip-warn">modified</span>}
                    {info.status?.clean && <span className="chip chip-ok">clean</span>}
                  </>
                )}
                {isActive && <span className="chip chip-active">active</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── About View ───────────────────────────────────────────────────────────
function AboutView() {
  return (
    <div className="about-view">
      <div className="about-header">
        <h1>Git Push Studio</h1>
        <p className="about-tagline">Professional Git Automation Platform</p>
        <span className="about-version">Version 1.0.0</span>
      </div>

      <div className="about-section">
        <h3>About</h3>
        <p>Git Push Studio is a modern desktop application designed to streamline and automate Git repository workflows through an intuitive graphical interface. Built for developers, agencies, freelancers, and teams who value efficiency and reliability.</p>
      </div>

      <div className="about-section">
        <h3>Features</h3>
        <ul>
          <li>One-click deployment pipeline (add → commit → push)</li>
          <li>Branch management (create, switch, rename, delete)</li>
          <li>Multi-repository workspace</li>
          <li>Remote authentication (PAT, SSH, system credentials)</li>
          <li>Real-time activity console</li>
          <li>Repository status monitoring</li>
        </ul>
      </div>

      <div className="about-section">
        <h3>Technology Stack</h3>
        <div className="tech-grid">
          <span className="tech-badge">React</span>
          <span className="tech-badge">TypeScript</span>
          <span className="tech-badge">Tauri</span>
          <span className="tech-badge">Rust</span>
        </div>
      </div>

      <div className="about-section">
        <h3>Developer</h3>
        <p><strong>Trendloom Studio</strong></p>
        <p>Lead Developer: Ajit Waghare</p>
        <p>© 2026 Trendloom Studio. All rights reserved.</p>
      </div>

      <div className="about-section">
        <h3>License</h3>
        <p>Proprietary Software</p>
        <p className="about-legal">Unauthorized copying, modification, distribution, or commercial use is prohibited without written permission from Trendloom Studio.</p>
      </div>
    </div>
  );
}

// ─── Contact View ─────────────────────────────────────────────────────────
function ContactView() {
  return (
    <div className="contact-view">
      <div className="contact-header">
        <h2>Contact & Support</h2>
        <p>Get in touch with Trendloom Studio</p>
      </div>

      <div className="contact-cards">
        <div className="contact-card">
          <div className="contact-icon">{Icon.mail}</div>
          <h3>Email</h3>
          <a href="mailto:ajit@trendloom.in">ajit@trendloom.in</a>
        </div>

        <div className="contact-card">
          <div className="contact-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>
            </svg>
          </div>
          <h3>Phone</h3>
          <a href="tel:+918108046050">+91 8108046050</a>
        </div>

        <div className="contact-card">
          <div className="contact-icon">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
            </svg>
          </div>
          <h3>Website</h3>
          <a href="https://trendloom.in" target="_blank" rel="noopener noreferrer">trendloom.in</a>
        </div>
      </div>

      <div className="contact-section">
        <h3>Technical Support</h3>
        <p>For technical assistance, bug reports, or feature requests, please contact us via email. Include details about your system, Git Push Studio version, and a description of the issue.</p>
      </div>

      <div className="contact-section">
        <h3>Business Inquiries</h3>
        <p>For licensing, partnerships, or custom development inquiries, reach out to us directly. We're open to collaboration opportunities.</p>
      </div>
    </div>
  );
}

// ─── Console View ─────────────────────────────────────────────────────────
function ConsoleView({ logs, onClear }) {
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight;
  }, [logs]);

  return (
    <div className="console-view">
      <div className="console-view-header">
        <div>
          <h2>Activity Console</h2>
          <p>{logs.length} entries</p>
        </div>
        <button className="btn-sm danger" onClick={onClear}>Clear</button>
      </div>
      <div className="console-full" ref={ref}>
        {logs.length === 0 && <span className="console-empty">No activity yet.</span>}
        {logs.flatMap((log, i) => {
          const lines = [];
          if (log.step) lines.push(
            <div key={`c-${i}`} className="log-line cmd">
              <span className="log-ts">{new Date().toLocaleTimeString()}</span>
              <span className="log-n">{(i + 1).toString().padStart(3, "0")}</span>
              <span>$ {log.step}</span>
            </div>
          );
          if (log.output?.trim()) log.output.split("\n").filter(Boolean).forEach((l, j) => lines.push(
            <div key={`co-${i}-${j}`} className={`log-line ${log.success ? "ok" : "err"}`}>
              <span className="log-ts">{new Date().toLocaleTimeString()}</span>
              <span className="log-n">&nbsp;&nbsp;&nbsp;</span>
              <span>{l}</span>
            </div>
          ));
          return lines;
        })}
      </div>
    </div>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState("deploy");
  const [repo, setRepo] = useState("");
  const [recentRepos, setRecentRepos] = useState(() => {
    try { return JSON.parse(localStorage.getItem("recent_repos") || "[]"); } catch { return []; }
  });
  const [logs, setLogs] = useState([]);

  const onLog = useCallback((entry) => setLogs(prev => [...prev, entry]), []);

  // Listen for backend git-log events
  useEffect(() => {
    const unlisten = listen("git-log", (e) => {
      const { step, output, success } = e.payload;
      setLogs(prev => [...prev, { step, output, success }]);
    });
    return () => { unlisten.then(fn => fn()); };
  }, []);

  const addToRecent = useCallback((path) => {
    setRecentRepos(prev => {
      const updated = [path, ...prev.filter(p => p !== path)].slice(0, 10);
      localStorage.setItem("recent_repos", JSON.stringify(updated));
      return updated;
    });
  }, []);

  const selectRepo = async (path) => {
    try {
      await invoke("validate_git_repo", { path });
      setRepo(path);
      addToRecent(path);
      setLogs([]);
      setActiveTab("deploy");
    } catch (e) {
      onLog({ step: "Validation", output: String(e), success: false });
    }
  };

  const openFolder = async () => {
    const selected = await open({ directory: true, multiple: false });
    if (selected) await selectRepo(selected);
  };

  // Auto-load CWD on startup
  useEffect(() => {
    (async () => {
      try {
        const dir = await invoke("get_project_dir");
        if (dir) await selectRepo(dir);
      } catch (_) {}
    })();
  }, []);

  const folderName = getFolderName(repo);

  const tabs = [
    { id: "deploy", label: "Deploy", icon: Icon.deploy },
    { id: "branches", label: "Branches", icon: Icon.branch },
    { id: "repos", label: "Repositories", icon: Icon.repos },
    { id: "console", label: "Console", icon: Icon.console },
    { id: "about", label: "About", icon: Icon.info },
    { id: "contact", label: "Contact", icon: Icon.mail },
  ];

  return (
    <div className="app">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-mark">{Icon.logo}</div>
          <div className="logo-text">
            <span className="logo-name">Git Push Studio</span>
            <span className="logo-by">by Trendloom</span>
          </div>
        </div>

        {/* Repo Selector */}
        <div className="sidebar-repo" onClick={openFolder} title="Open repository">
          <div className="sidebar-repo-icon">{Icon.folder}</div>
          <div className="sidebar-repo-info">
            <span className="sidebar-repo-name">{folderName || "Open Repository…"}</span>
            {repo && <span className="sidebar-repo-path">{repo}</span>}
          </div>
        </div>

        {/* Nav */}
        <nav className="sidebar-nav">
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`nav-item ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.id === "console" && logs.length > 0 && (
                <span className="nav-badge">{logs.length}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span>v1.0.0 · © 2026 Trendloom</span>
        </div>
      </aside>

      {/* Main */}
      <main className="main">
        {activeTab === "deploy" && (
          <DeployView repo={repo} logs={logs} onLog={onLog} />
        )}
        {activeTab === "branches" && (
          <BranchesView repo={repo} onLog={onLog} />
        )}
        {activeTab === "repos" && (
          <ReposView repo={repo} recentRepos={recentRepos} onSelectRepo={selectRepo} onLog={onLog} />
        )}
        {activeTab === "console" && (
          <ConsoleView logs={logs} onClear={() => setLogs([])} />
        )}
        {activeTab === "about" && <AboutView />}
        {activeTab === "contact" && <ContactView />}
      </main>
    </div>
  );
}
