import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { invoke } from "@tauri-apps/api/core";
import { open } from "@tauri-apps/plugin-dialog";
import { listen } from "@tauri-apps/api/event";
import "./App.css";

// ─── Icons ────────────────────────────────────────────────────────────────
const I = {
  logo: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg>,
  deploy: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 2L11 13"/><path d="M22 2L15 22L11 13L2 9L22 2Z"/></svg>,
  branch: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>,
  repos: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>,
  console: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>,
  info: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>,
  mail: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  moon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
  sun: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/></svg>,
  folder: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>,
  check: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  plus: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  trash: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>,
  edit: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
  refresh: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>,
  download: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  search: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>,
  settings: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v2m0 18v2m9-9h-2M3 12H1m15.36-6.36-1.42 1.42M7.05 16.95l-1.41 1.41M18.36 18.36l-1.41-1.41M7.05 7.05 5.64 5.64"/></svg>,
  tag: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
  box: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
  layers: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>,
  link: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>,
  history: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  star: <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  starO: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  undo: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>,
  copy: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  hook: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/></svg>,
  user: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  upload: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
  x: <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
  clock: <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  dashboard: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>,
};

// ─── Helpers ──────────────────────────────────────────────────────────────
const getFolderName = (p) => { if (!p) return ""; const parts = p.split(/[/\\]/); return parts[parts.length - 1] || p; };
const ls = { get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } }, set: (k, v) => localStorage.setItem(k, JSON.stringify(v)) };

/**
 * Parses a provider-specific permission string into a standardized object.
 * Format: "admin:true,push:true,pull:true" or "access_level:40"
 */
const parsePermissions = (permStr) => {
  const p = { admin: false, write: false, read: true, owner: false, label: "Read Only" };
  if (!permStr) return p;

  if (permStr.includes("admin:")) {
    // GitHub format
    p.admin = permStr.includes("admin:true");
    p.write = permStr.includes("push:true");
    p.read = permStr.includes("pull:true");
    if (p.admin) p.label = "Administrator";
    else if (p.write) p.label = "Read & Write";
  } else if (permStr.includes("access_level:")) {
    // GitLab format (20=reporter/read, 30=developer/write, 40=maintainer, 50=owner)
    const level = parseInt(permStr.split(":")[1] || "0", 10);
    p.read = level >= 20;
    p.write = level >= 30;
    p.admin = level >= 40;
    p.owner = level >= 50;
    if (p.owner) p.label = "Owner";
    else if (p.admin) p.label = "Maintainer";
    else if (p.write) p.label = "Developer";
    else if (p.read) p.label = "Reporter";
  }
  return p;
};

// ─── DiffModal ────────────────────────────────────────────────────────────
function DiffModal({ repo, filePath, onClose }) {
  const [diff, setDiff] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    invoke("get_file_diff", { path: repo, filePath }).then(setDiff).catch(e => setDiff(String(e))).finally(() => setLoading(false));
  }, [repo, filePath]);
  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{filePath}</h3>
          <button className="modal-close" onClick={onClose}>{I.x}</button>
        </div>
        <div className="diff-body">
          {loading ? <span className="console-empty">Loading…</span> : diff.split("\n").map((line, i) => {
            const cls = line.startsWith("+") && !line.startsWith("+++") ? "add" : line.startsWith("-") && !line.startsWith("---") ? "del" : line.startsWith("@@") ? "hunk" : "ctx";
            return <div key={i} className={`diff-line ${cls}`}>{line || " "}</div>;
          })}
        </div>
      </div>
    </div>
  );
}

// ─── FileChanges ──────────────────────────────────────────────────────────
function FileChanges({ repo, onLog }) {
  const [files, setFiles] = useState([]);
  const [open2, setOpen2] = useState(true);
  const [diffFile, setDiffFile] = useState(null);
  useEffect(() => {
    if (!repo) return;
    invoke("get_file_changes", { path: repo }).then(setFiles).catch(() => {});
  }, [repo]);
  const conflicts = files.filter(f => f.status === "conflicted" || f.status === "C");
  const statusChar = (s) => s === "added" ? "A" : s === "deleted" ? "D" : s === "conflicted" ? "C" : "M";
  return (
    <>
      {conflicts.length > 0 && (
        <div className="conflict-banner">
          <span>⚠ Merge conflicts in {conflicts.length} file(s)</span>
          <button className="btn-sm danger" onClick={() => invoke("open_in_vscode", { path: repo })}>Open in VS Code</button>
        </div>
      )}
      <div className="file-changes-section">
        <div className="file-changes-header" onClick={() => setOpen2(!open2)}>
          <span>Changed Files ({files.length})</span>
          <span style={{ color: "var(--text-dim)", fontSize: 12 }}>{open2 ? "▾" : "▸"}</span>
        </div>
        {open2 && (
          <div className="file-changes-list">
            {files.length === 0 && <span style={{ fontSize: 12, color: "var(--text-dim)" }}>No changes detected</span>}
            {files.map((f, i) => (
              <div key={i} className="file-change-item" onClick={() => setDiffFile(f.path)}>
                <span className={`file-change-status ${statusChar(f.status)}`}>{statusChar(f.status)}</span>
                <span className="file-change-path">{f.path}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {diffFile && <DiffModal repo={repo} filePath={diffFile} onClose={() => setDiffFile(null)} />}
    </>
  );
}

// ─── DeployView ───────────────────────────────────────────────────────────
// ─── Constants ──────────────────────────────────────────────────────────
const DEFAULT_TEMPLATES = [
  "feat: ",
  "fix: ",
  "docs: ",
  "refactor: ",
  "chore: ",
  "test: ",
  "style: ",
  "perf: ",
  "ci: ",
  "build: "
];

// ─── DeployView ───────────────────────────────────────────────────────────
function DeployView({ repo, activeAccount, logs, onLog }) {
  const [message, setMessage] = useState("");
  const [commitStatus, setCommitStatus] = useState("idle"); // idle | processing | done | failed
  const [pushStatus, setPushStatus] = useState("idle");     // idle | processing | success | failed
  const [remoteUrl, setRemoteUrl] = useState("");
  const [token, setToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState("");
  const [savedRemote, setSavedRemote] = useState("");
  const [repoStatus, setRepoStatus] = useState(null);
  const [templates, setTemplates] = useState(() => {
    const saved = ls.get("commit_templates", []);
    const sanitized = Array.isArray(saved) ? saved.filter(t => typeof t === "string") : [];
    // Combine defaults and custom, ensuring uniqueness
    return [...new Set([...sanitized, ...DEFAULT_TEMPLATES])];
  });
  const [pendingCommits, setPendingCommits] = useState([]);
  const [cachedRepo, setCachedRepo] = useState(null);
  const consoleRef = useRef(null);

  const PROTECTED_BRANCHES = ["main", "master", "production", "prod", "release"];

  useEffect(() => { if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight; }, [logs]);

  const refreshStatus = useCallback(async () => {
    if (!repo) return;
    try {
      const st = await invoke("get_repo_status", { path: repo });
      setRepoStatus(st);
      // fetch commits ahead of remote = pending pushes
      const history = await invoke("get_commit_history", { path: repo, limit: 20 });
      setPendingCommits(history.slice(0, st.ahead));

      // Fetch cached metadata for permissions
      const allCached = await invoke("get_cached_repositories", {});
      const matched = allCached.find(r => {
        // Simple heuristic: match by name or remote
        return repo.toLowerCase().endsWith(r.name.toLowerCase()) || (st.remote && st.remote.includes(r.full_name));
      });
      setCachedRepo(matched);
    } catch (_) {}
  }, [repo]);

  const loadRepo = useCallback(async () => {
    if (!repo) return;
    setCommitStatus("idle"); setPushStatus("idle"); setVerifyError("");
    try {
      await invoke("validate_git_repo", { path: repo });
      onLog({ step: "Validation", output: "✓ Valid Git repository", success: true });
      const remote = await invoke("get_git_remote", { path: repo });
      if (remote) { setRemoteUrl(remote); setSavedRemote(remote); }
      await refreshStatus();
      const savedTok = localStorage.getItem(`git_token_${repo}`) || "";
      if (savedTok) setToken(savedTok);
      if (remote) {
        setIsVerifying(true);
        try {
          await invoke("verify_remote_access", { path: repo, url: remote, token: savedTok || null });
          setIsVerified(true);
          onLog({ step: "Authentication", output: `✓ Remote verified: ${remote}`, success: true });
        } catch (e) { setVerifyError(String(e)); }
        finally { setIsVerifying(false); }
      }
    } catch (e) { onLog({ step: "Validation", output: `✗ ${e}`, success: false }); }
  }, [repo, onLog, refreshStatus]);

  useEffect(() => { loadRepo(); }, [loadRepo]);

  const verifyAndSave = async () => {
    if (!remoteUrl.trim()) return;
    setIsVerifying(true); setVerifyError("");
    try {
      await invoke("verify_remote_access", { path: repo, url: remoteUrl, token: token || null });
      await invoke("set_git_remote", { path: repo, url: remoteUrl });
      setSavedRemote(remoteUrl); setIsVerified(true);
      if (token) localStorage.setItem(`git_token_${repo}`, token);
      onLog({ step: "Authentication", output: `✓ Remote verified`, success: true });
    } catch (e) { setIsVerified(false); setVerifyError(String(e)); }
    finally { setIsVerifying(false); }
  };

  // Step 1: Stage + Commit only (no push)
  const handleCommit = async () => {
    if (!repo || !message.trim()) return;
    setCommitStatus("processing");
    try {
      onLog({ step: "git add .", output: "Staging all changes…", success: true });
      const result = await invoke("stage_and_commit", { path: repo, message });
      onLog({ step: "git add .", output: result.add_output, success: result.add_success });
      onLog({ step: "git commit", output: result.commit_output, success: result.commit_success });
      if (result.commit_success || result.nothing_to_commit) {
        setCommitStatus("done");
        setPushStatus("idle");
        await refreshStatus();
        setMessage(""); // Clear message after successful commit
      } else {
        setCommitStatus("failed");
      }
    } catch (e) {
      onLog({ step: "Commit", output: String(e), success: false });
      setCommitStatus("failed");
    }
  };

  // Step 2: Explicit push with confirmation + protected branch warning
  const handlePush = async () => {
    if (!repo || !isVerified) return;
    const branch = repoStatus?.branch || "";
    const isProtected = PROTECTED_BRANCHES.includes(branch.toLowerCase());

    let confirmMsg = `Push ${pendingCommits.length > 0 ? pendingCommits.length + " commit(s)" : "changes"} to remote origin/${branch}?`;
    if (isProtected) {
      confirmMsg = `⚠️ WARNING: You are pushing directly to the protected branch "${branch}".\n\nThis cannot be undone remotely.\n\n${confirmMsg}`;
    }
    if (!window.confirm(confirmMsg)) return;

    setPushStatus("processing");
    try {
      const result = await invoke("push_only", { path: repo, token: token || null });
      onLog({ step: "git push", output: result.output, success: result.success });
      setPushStatus(result.success ? "success" : "failed");
      if (result.success) await refreshStatus();
    } catch (e) {
      onLog({ step: "git push", output: String(e), success: false });
      setPushStatus("failed");
    }
  };

  const undoCommit = async () => {
    if (!window.confirm("Undo last commit? Changes will be kept (soft reset).")) return;
    try {
      await invoke("undo_last_commit", { path: repo, keepChanges: true });
      onLog({ step: "Undo", output: "✓ Last commit undone (changes kept)", success: true });
      await refreshStatus();
      setCommitStatus("idle"); setPushStatus("idle");
    } catch (e) { onLog({ step: "Undo", output: String(e), success: false }); }
  };

  const saveTemplate = () => {
    if (!message.trim()) return;
    setTemplates(prev => {
      const updated = [message.trim(), ...prev.filter(t => t !== message.trim())].slice(0, 20);
      ls.set("commit_templates", updated.filter(t => !DEFAULT_TEMPLATES.includes(t)));
      return updated;
    });
    alert("Template saved!");
  };

  const clearTemplates = () => {
    if (!window.confirm("Clear all custom templates? Default templates will remain.")) return;
    ls.set("commit_templates", []);
    setTemplates(DEFAULT_TEMPLATES);
  };


  const isProtectedBranch = PROTECTED_BRANCHES.includes((repoStatus?.branch || "").toLowerCase());
  const perms = parsePermissions(cachedRepo?.permissions);
  const canCommit = repo && message.trim() && commitStatus !== "processing" && pushStatus !== "processing" && perms.write;
  const canPush = repo && isVerified && commitStatus !== "processing" && pushStatus !== "processing" && perms.write;

  return (
    <div className="view-layout">
      <section className="panel">
        <div className="panel-header-row">
          <div className="panel-header">
            <h2>Deploy</h2>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <p>Commit and push to remote</p>
              {cachedRepo && (
                <span className={`chip ${perms.write ? "chip-ok" : "chip-mute"}`} style={{ fontSize: 9 }}>{perms.label}</span>
              )}
            </div>
          </div>
          {repo && <button className="btn-sm" onClick={() => invoke("open_in_vscode", { path: repo })} title="Open in VS Code">VS Code</button>}
        </div>

        {/* Repo Status */}
        {repoStatus && (
          <div className="status-chips">
            <span className="chip chip-branch">{repoStatus.branch}</span>
            {isProtectedBranch && <span className="chip chip-danger">⚠ protected</span>}
            {repoStatus.ahead > 0 && <span className="chip chip-warn">↑ {repoStatus.ahead} ahead</span>}
            {repoStatus.behind > 0 && <span className="chip chip-info">↓ {repoStatus.behind} behind</span>}
            {repoStatus.staged > 0 && <span className="chip chip-info">{repoStatus.staged} staged</span>}
            {repoStatus.unstaged > 0 && <span className="chip chip-warn">{repoStatus.unstaged} modified</span>}
            {repoStatus.untracked > 0 && <span className="chip chip-mute">{repoStatus.untracked} untracked</span>}
            {repoStatus.clean && repoStatus.ahead === 0 && <span className="chip chip-ok">In sync</span>}
          </div>
        )}

        {/* Pending commits */}
        {pendingCommits.length > 0 && (
          <div className="pending-commits">
            <div className="pending-header">{I.clock} {pendingCommits.length} commit{pendingCommits.length > 1 ? "s" : ""} ready to push</div>
            {pendingCommits.slice(0, 3).map(c => (
              <div key={c.hash} className="pending-item">
                <span className="pending-hash">{c.short_hash}</span>
                <span className="pending-msg">{c.message}</span>
              </div>
            ))}
            {pendingCommits.length > 3 && <span className="pending-more">+{pendingCommits.length - 3} more</span>}
          </div>
        )}

        {/* Remote Auth */}
        {repo && (
          <div className="form-section">
            <label className="form-label">Remote & Auth</label>
            {isVerified && savedRemote ? (
              <div className="verified-remote">
                <div className="verified-row"><span className="vr-label">Origin</span><span className="vr-value" title={savedRemote}>{savedRemote}</span></div>
                <div className="verified-row"><span className="vr-label">Status</span><span className="vr-status ok">{I.check} Verified</span></div>
                <button className="btn-link-danger" onClick={() => { setIsVerified(false); setSavedRemote(""); }}>Disconnect</button>
              </div>
            ) : (
              <div className="auth-card">
                <input type="text" value={remoteUrl} onChange={e => setRemoteUrl(e.target.value)} placeholder="https://github.com/owner/repo.git" disabled={isVerifying} />
                {remoteUrl.startsWith("https://") && (
                  <div className="password-row">
                    <input type={showToken ? "text" : "password"} value={token} onChange={e => setToken(e.target.value)} placeholder="Personal Access Token (optional)" disabled={isVerifying} />
                    <button className="btn-toggle" onClick={() => setShowToken(!showToken)}>{showToken ? "Hide" : "Show"}</button>
                  </div>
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
            <span className={`char-count ${message.length > 400 ? "warn" : ""}`}>{message.length}/500</span>
          </div>
          <div className="commit-toolbar">
            <select value="" onChange={e => { 
              if (e.target.value === "CLEAR_ALL") { clearTemplates(); }
              else if (e.target.value) setMessage(e.target.value); 
            }} style={{ flex: 1 }}>
              <option value="">Load template…</option>
              <optgroup label="System Defaults">
                {DEFAULT_TEMPLATES.map(t => <option key={t} value={t}>{t}</option>)}
              </optgroup>
              {templates.some(t => !DEFAULT_TEMPLATES.includes(t)) && (
                <optgroup label="Custom Templates">
                  {templates.filter(t => !DEFAULT_TEMPLATES.includes(t)).map((t, i) => (
                    <option key={i} value={t}>{t.slice(0, 50)}{t.length > 50 ? "…" : ""}</option>
                  ))}
                </optgroup>
              )}
              <option value="CLEAR_ALL">⚠ Clear custom templates…</option>
            </select>
            <button className="btn-sm" onClick={saveTemplate} title="Save as template">{I.upload} Save</button>
          </div>
          <textarea className="commit-textarea" value={message} onChange={e => setMessage(e.target.value)} placeholder="feat: describe your changes…" maxLength={500} disabled={commitStatus === "processing"} />
          <div className="quick-tags">
            {["feat","fix","docs","refactor","chore"].map(t => (
              <button key={t} className="tag-btn" onClick={() => setMessage(`${t}: ${message.replace(/^\w+:\s*/,"")}`)}>{t}</button>
            ))}
          </div>
        </div>

        {repo && <FileChanges repo={repo} onLog={onLog} />}

        {/* Two-step action area */}
        <div className="deploy-actions">
          {/* Step 1: Commit */}
          <div className="deploy-step">
            <div className="deploy-step-label">Step 1</div>
            <button
              className={`btn-commit ${commitStatus}`}
              onClick={handleCommit}
              disabled={!canCommit}
              title={!perms.write ? "You do not have write permissions for this repository." : ""}
            >
              {commitStatus === "processing" && <><span className="spinner" /> Committing…</>}
              {commitStatus === "idle" && (perms.write ? "Create Commit" : "Read Only Mode")}
              {commitStatus === "done" && "✓ Committed — Commit Again"}
              {commitStatus === "failed" && "✗ Commit Failed — Retry"}
            </button>
          </div>

          <div className="deploy-divider">→</div>

          {/* Step 2: Push */}
          <div className="deploy-step">
            <div className="deploy-step-label">Step 2</div>
            <button
              className={`btn-push-repo ${pushStatus} ${isProtectedBranch ? "protected" : ""}`}
              onClick={handlePush}
              disabled={!canPush}
              title={!perms.write ? "You do not have write permissions for this repository." : ""}
            >
              {pushStatus === "processing" && <><span className="spinner" /> Pushing…</>}
              {pushStatus === "idle" && (perms.write ? (isProtectedBranch ? `⚠ Push Repository (${repoStatus?.branch})` : "Push Repository") : "Push Disabled")}
              {pushStatus === "success" && "✓ Push Successful"}
              {pushStatus === "failed" && "✗ Push Failed — Retry"}
            </button>
          </div>
        </div>

        {/* Independent operations */}
        <div className="repo-ops">
          <button className="btn-sm" onClick={() => invoke("pull_branch", { path: repo }).then(o => onLog({ step: "git pull", output: o || "✓ Pulled", success: true })).catch(e => onLog({ step: "git pull", output: String(e), success: false })).then(refreshStatus)} disabled={!repo}>
            {I.download} Pull
          </button>
          <button className="btn-sm" onClick={() => invoke("fetch_remote", { path: repo }).then(o => onLog({ step: "git fetch", output: o || "✓ Fetched", success: true })).catch(e => onLog({ step: "git fetch", output: String(e), success: false })).then(refreshStatus)} disabled={!repo}>
            {I.refresh} Fetch
          </button>
          <button className="btn-sm" onClick={refreshStatus} disabled={!repo}>
            {I.refresh} Sync Status
          </button>
          <button className="btn-sm" onClick={undoCommit} disabled={!repo}>
            {I.undo} Undo Commit
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header"><h2>Pipeline</h2><p>Execution monitor</p></div>
        <div className="pipeline-steps">
          {[
            ["validate",     "Validate Repository"],
            ["authenticate", "Verify Remote"],
            ["add",          "Stage Changes"],
            ["commit",       "Create Commit"],
            ["push",         "Push Repository"],
          ].map(([key, label], i) => {
            let s = "pending";
            if (key === "validate")     { const l = logs.find(l => l.step === "Validation"); s = l ? (l.success ? "completed" : "failed") : (repo ? "completed" : "pending"); }
            if (key === "authenticate") { s = isVerified ? "completed" : isVerifying ? "running" : verifyError ? "failed" : "pending"; }
            if (key === "add")          { const l = logs.find(l => l.step === "git add ."); s = l ? (l.success ? "completed" : "failed") : commitStatus === "processing" ? "running" : "pending"; }
            if (key === "commit")       { const l = logs.find(l => l.step === "git commit"); s = l ? (l.success ? "completed" : "failed") : commitStatus === "processing" ? "running" : "pending"; }
            if (key === "push")         { const l = logs.find(l => l.step === "git push"); s = l ? (l.success ? "completed" : "failed") : pushStatus === "processing" ? "running" : "pending"; }
            return (
              <div key={key} className={`pipeline-step ${s}`}>
                <div className="step-left"><span className="step-num">{i+1}</span><span className="step-label">{label}</span></div>
                <span className={`step-badge ${s}`}>{s}</span>
              </div>
            );
          })}
        </div>
        <div className="console-box">
          <div className="console-bar">
            <div className="console-dots"><span/><span/><span/></div>
            <span className="console-title-text">terminal.output</span>
          </div>
          <div className="console-body" ref={consoleRef}>
            {logs.length === 0 ? <span className="console-empty">Select a repository to begin.</span> :
              logs.flatMap((log, i) => {
                const lines = [];
                if (log.step) lines.push(<div key={`c${i}`} className="log-line cmd"><span className="log-n">{(i*2+1).toString().padStart(2,"0")}</span><span>$ {log.step}</span></div>);
                if (log.output?.trim()) log.output.split("\n").filter(Boolean).forEach((l,j) => lines.push(
                  <div key={`o${i}${j}`} className={`log-line ${log.success?"ok":"err"}`}><span className="log-n">{(i*2+2).toString().padStart(2,"0")}</span><span>{l}</span></div>
                ));
                return lines;
              })
            }
          </div>
        </div>
      </section>
    </div>
  );
}

// ─── HistoryView ──────────────────────────────────────────────────────────
const GRAPH_COLORS = [
  "#388bfd", // Blue
  "#56c288", // Green
  "#f97316", // Orange
  "#a855f7", // Purple
  "#f43f5e", // Pink
  "#eab308", // Yellow
  "#22d3ee", // Cyan
];

function computeCommitGraph(commits) {
  if (!commits || commits.length === 0) return { rows: [], maxCols: 0 };

  const tracks = [];
  const rows = [];

  for (let r = 0; r < commits.length; r++) {
    const commit = commits[r];
    const hash = commit.hash;
    const parents = commit.parents || [];

    let nodeCol = tracks.indexOf(hash);
    if (nodeCol === -1) {
      nodeCol = tracks.findIndex(t => t === null);
      if (nodeCol === -1) {
        nodeCol = tracks.length;
        tracks.push(hash);
      } else {
        tracks[nodeCol] = hash;
      }
    }

    const tracksBefore = [...tracks];
    tracks[nodeCol] = null;

    const parentCols = [];
    parents.forEach((parentHash, pIdx) => {
      let pCol = tracks.indexOf(parentHash);
      if (pCol === -1) {
        if (pIdx === 0) {
          tracks[nodeCol] = parentHash;
          pCol = nodeCol;
        } else {
          pCol = tracks.findIndex(t => t === null);
          if (pCol === -1) {
            pCol = tracks.length;
            tracks.push(parentHash);
          } else {
            tracks[pCol] = parentHash;
          }
        }
      }
      parentCols.push(pCol);
    });

    rows.push({
      commit,
      nodeCol,
      tracksBefore,
      tracksAfter: [...tracks],
      parentCols,
    });
  }

  let maxCols = 1;
  rows.forEach(row => {
    maxCols = Math.max(maxCols, row.tracksBefore.length, row.tracksAfter.length);
  });

  return { rows, maxCols };
}

function HistoryView({ repo, onLog }) {
  const [commits, setCommits] = useState([]);
  const [query, setQuery] = useState("");
  const [branch, setBranch] = useState("");
  const [copied, setCopied] = useState("");
  const debounceRef = useRef(null);

  const loadHistory = useCallback(async () => {
    if (!repo) return;
    try {
      const list = await invoke("get_commit_history", { path: repo, limit: 100 });
      setCommits(list);
    } catch (e) { onLog({ step: "History", output: String(e), success: false }); }
  }, [repo, onLog]);

  useEffect(() => { loadHistory(); }, [loadHistory]);

  useEffect(() => {
    if (!repo) return;
    invoke("list_branches", { path: repo }).then(bs => setBranch(bs.find(b => b.current)?.name || "")).catch(() => {});
  }, [repo]);

  useEffect(() => {
    clearTimeout(debounceRef.current);
    if (!repo) return;
    debounceRef.current = setTimeout(async () => {
      if (!query.trim()) { loadHistory(); return; }
      try { const r = await invoke("search_commits", { path: repo, query }); setCommits(r); } catch {}
    }, 400);
    return () => clearTimeout(debounceRef.current);
  }, [query, repo, loadHistory]);

  const copyHash = (hash) => {
    navigator.clipboard.writeText(hash);
    setCopied(hash);
    setTimeout(() => setCopied(""), 1500);
  };

  const { rows: graphRows, maxCols } = useMemo(() => computeCommitGraph(commits), [commits]);

  if (!repo) return <div className="empty-state">Select a repository to view history.</div>;

  return (
    <div className="history-view">
      <div className="history-header">
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
          <h2>Commit History</h2>
          <span className="chip chip-branch">{branch}</span>
        </div>
        <div className="history-search">
          <span className="history-search-icon">{I.search}</span>
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search commits…" />
        </div>
      </div>
      <div className="commit-list">
        {commits.length === 0 && <div className="empty-state">No commits found.</div>}
        {commits.map((commit, r) => {
          const row = graphRows[r];
          return (
            <div key={commit.hash} className="commit-item" onClick={() => copyHash(commit.hash)}>
              {row && (
                <svg className="commit-graph-svg" width={(maxCols || 1) * 14 + 10} height={48}>
                  {row.tracksBefore.map((trackHash, c) => {
                    if (!trackHash) return null;
                    const x1 = c * 14 + 10;
                    if (trackHash !== commit.hash) {
                      // Passing branch line
                      return (
                        <line
                          key={`pass-${c}`}
                          x1={x1}
                          y1={0}
                          x2={x1}
                          y2={48}
                          stroke={GRAPH_COLORS[c % GRAPH_COLORS.length]}
                          strokeWidth={2}
                          strokeLinecap="round"
                        />
                      );
                    } else if (c !== row.nodeCol) {
                      // Merge curve into current commit
                      const x2 = row.nodeCol * 14 + 10;
                      return (
                        <path
                          key={`merge-${c}`}
                          d={`M ${x1} 0 C ${x1} 12, ${x2} 12, ${x2} 24`}
                          fill="none"
                          stroke={GRAPH_COLORS[c % GRAPH_COLORS.length]}
                          strokeWidth={2}
                          strokeLinecap="round"
                        />
                      );
                    }
                    return null;
                  })}
                  
                  {row.parentCols.map((pCol) => {
                    const x1 = row.nodeCol * 14 + 10;
                    const x2 = pCol * 14 + 10;
                    return (
                      <path
                        key={`parent-${pCol}`}
                        d={`M ${x1} 24 C ${x1} 36, ${x2} 36, ${x2} 48`}
                        fill="none"
                        stroke={GRAPH_COLORS[row.nodeCol % GRAPH_COLORS.length]}
                        strokeWidth={2}
                        strokeLinecap="round"
                      />
                    );
                  })}

                  <circle
                    className="commit-graph-node"
                    cx={row.nodeCol * 14 + 10}
                    cy={24}
                    r={4}
                    fill={GRAPH_COLORS[row.nodeCol % GRAPH_COLORS.length]}
                    stroke="var(--bg-panel)"
                    strokeWidth={2}
                  />
                </svg>
              )}
              <span className="commit-hash">{commit.short_hash}</span>
              <div className="commit-info">
                <div className="commit-msg">{commit.message}</div>
                <div className="commit-meta">{commit.author} · {commit.date}</div>
              </div>
              <span className="commit-branch-chip">{branch}</span>
              <span className="copy-hint">{copied === commit.hash ? "✓ Copied" : I.copy}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── BranchesView ─────────────────────────────────────────────────────────
function BranchesView({ repo, onLog }) {
  const [branches, setBranches] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newBranch, setNewBranch] = useState("");
  const [renaming, setRenaming] = useState(null);
  const [currentBranch, setCurrentBranch] = useState("");
  const [busyBranch, setBusyBranch] = useState("");

  const load = useCallback(async () => {
    if (!repo) return;
    setLoading(true);
    try {
      const list = await invoke("list_branches", { path: repo });
      setBranches(list);
      setCurrentBranch(list.find(b => b.current)?.name || "");
    } catch (e) { onLog({ step: "Branches", output: String(e), success: false }); }
    finally { setLoading(false); }
  }, [repo, onLog]);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    const name = newBranch.trim(); if (!name) return;
    setBusyBranch(name);
    try { await invoke("create_branch", { path: repo, name }); setNewBranch(""); await load(); onLog({ step: "Branch", output: `✓ Created: ${name}`, success: true }); }
    catch (e) { onLog({ step: "Branch", output: String(e), success: false }); }
    finally { setBusyBranch(""); }
  };

  const switchTo = async (name) => {
    if (name === currentBranch) return;
    setBusyBranch(name);
    try { await invoke("switch_branch", { path: repo, name }); await load(); onLog({ step: "Branch", output: `✓ Switched to: ${name}`, success: true }); }
    catch (e) { onLog({ step: "Branch", output: String(e), success: false }); }
    finally { setBusyBranch(""); }
  };

  const saveRename = async () => {
    if (!renaming?.value.trim()) return;
    try { await invoke("rename_branch", { path: repo, oldName: renaming.name, newName: renaming.value.trim() }); setRenaming(null); await load(); }
    catch (e) { onLog({ step: "Branch", output: String(e), success: false }); }
  };

  const remove = async (name) => {
    if (!window.confirm(`Delete branch "${name}"?`)) return;
    setBusyBranch(name);
    try { await invoke("delete_branch", { path: repo, name, force: false }); await load(); }
    catch (e) { onLog({ step: "Branch", output: String(e), success: false }); }
    finally { setBusyBranch(""); }
  };

  if (!repo) return <div className="empty-state">Select a repository.</div>;

  return (
    <div className="branches-view">
      <div className="branches-header">
        <div><h2>Branch Management</h2><p>{branches.filter(b=>!b.remote).length} local · {branches.filter(b=>b.remote).length} remote</p></div>
        <div className="branches-actions">
          <button className="btn-sm" onClick={() => invoke("pull_branch",{path:repo}).then(()=>load()).catch(e=>onLog({step:"pull",output:String(e),success:false}))}>{I.download} Pull</button>
          <button className="btn-sm" onClick={() => invoke("fetch_remote",{path:repo}).then(()=>load()).catch(e=>onLog({step:"fetch",output:String(e),success:false}))}>{I.refresh} Fetch</button>
          <button className="btn-sm" onClick={load} disabled={loading}>{I.refresh}</button>
        </div>
      </div>
      <div className="new-branch-row">
        <input value={newBranch} onChange={e=>setNewBranch(e.target.value)} placeholder="new-branch-name" onKeyDown={e=>e.key==="Enter"&&create()} />
        <button className="btn-primary" onClick={create} disabled={!newBranch.trim()||!!busyBranch}>{I.plus} Create</button>
      </div>
      <div className="branch-list">
        {loading && <div style={{color:"var(--text-muted)",fontSize:13}}>Loading…</div>}
        {branches.filter(b=>!b.remote).map(b => (
          <div key={b.name} className={`branch-item ${b.current?"active":""}`}>
            {renaming?.name===b.name ? (
              <input className="rename-input" value={renaming.value} onChange={e=>setRenaming({...renaming,value:e.target.value})}
                onKeyDown={e=>{if(e.key==="Enter")saveRename();if(e.key==="Escape")setRenaming(null);}} autoFocus />
            ) : (
              <div className="branch-name-row">
                {b.current && <span className="branch-current-dot"/>}
                <span className="branch-name">{b.name}</span>
                {b.current && <span className="badge-current">current</span>}
              </div>
            )}
            <div className="branch-btns">
              {!b.current && <button className="btn-icon" onClick={()=>switchTo(b.name)} disabled={!!busyBranch} title="Switch">{busyBranch===b.name?<span className="spinner-sm"/>:I.branch}</button>}
              {renaming?.name===b.name
                ? <button className="btn-icon ok" onClick={saveRename}>{I.check}</button>
                : <button className="btn-icon" onClick={()=>setRenaming({name:b.name,value:b.name})} title="Rename">{I.edit}</button>}
              {!b.current && <button className="btn-icon danger" onClick={()=>remove(b.name)} title="Delete">{I.trash}</button>}
            </div>
          </div>
        ))}
        {branches.filter(b=>b.remote).length>0 && <>
          <div className="branch-section-label">Remote</div>
          {branches.filter(b=>b.remote).map(b=>(
            <div key={b.name} className="branch-item remote">
              <div className="branch-name-row"><span className="branch-name">{b.name}</span><span className="badge-remote">remote</span></div>
            </div>
          ))}
        </>}
      </div>
    </div>
  );
}

// ─── StashView ────────────────────────────────────────────────────────────
function StashView({ repo, onLog }) {
  const [stashes, setStashes] = useState([]);
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!repo) return;
    setLoading(true);
    try { setStashes(await invoke("list_stashes", { path: repo })); }
    catch (e) { onLog({ step: "Stash", output: String(e), success: false }); }
    finally { setLoading(false); }
  }, [repo, onLog]);

  useEffect(() => { load(); }, [load]);

  const act = async (fn, label) => {
    try { await fn(); onLog({ step: "Stash", output: `✓ ${label}`, success: true }); await load(); }
    catch (e) { onLog({ step: "Stash", output: String(e), success: false }); }
  };

  if (!repo) return <div className="empty-state">Select a repository.</div>;

  return (
    <div className="generic-view">
      <div><h2>Stash Manager</h2><p>{stashes.length} stashes</p></div>
      <div className="new-item-row">
        <input value={msg} onChange={e=>setMsg(e.target.value)} placeholder="Stash message (optional)" />
        <button className="btn-primary" onClick={()=>act(()=>invoke("create_stash",{path:repo,message:msg||"WIP"}), "Stash created").then(()=>setMsg(""))}>{I.plus} Stash</button>
      </div>
      {loading && <div style={{color:"var(--text-muted)",fontSize:13}}>Loading…</div>}
      {stashes.length===0 && !loading && <div className="empty-state">No stashes.</div>}
      {stashes.map(s=>(
        <div key={s.index} className="list-item">
          <div className="list-item-info">
            <span className="list-item-title">stash@{`{${s.index}}`}: {s.message}</span>
          </div>
          <div className="list-item-actions">
            <button className="btn-sm" onClick={()=>act(()=>invoke("apply_stash",{path:repo,index:s.index}),"Applied")}>Apply</button>
            <button className="btn-sm" onClick={()=>act(()=>invoke("pop_stash",{path:repo}),"Popped")}>Pop</button>
            <button className="btn-sm danger" onClick={()=>act(()=>invoke("drop_stash",{path:repo,index:s.index}),"Dropped")}>{I.trash}</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── TagsView ─────────────────────────────────────────────────────────────
function TagsView({ repo, onLog }) {
  const [tags, setTags] = useState([]);
  const [name, setName] = useState("");
  const [tagMsg, setTagMsg] = useState("");

  const load = useCallback(async () => {
    if (!repo) return;
    try { setTags(await invoke("list_tags", { path: repo })); } catch {}
  }, [repo]);

  useEffect(() => { load(); }, [load]);

  const create = async () => {
    if (!name.trim()) return;
    try {
      await invoke("create_tag", { path: repo, name: name.trim(), message: tagMsg || null });
      onLog({ step: "Tag", output: `✓ Created tag: ${name}`, success: true });
      setName(""); setTagMsg(""); await load();
    } catch (e) { onLog({ step: "Tag", output: String(e), success: false }); }
  };

  const del = async (n) => {
    if (!window.confirm(`Delete tag "${n}"?`)) return;
    try { await invoke("delete_tag", { path: repo, name: n }); await load(); } catch (e) { onLog({ step: "Tag", output: String(e), success: false }); }
  };

  const push = async (n) => {
    try { await invoke("push_tag", { path: repo, name: n }); onLog({ step: "Tag", output: `✓ Pushed tag: ${n}`, success: true }); }
    catch (e) { onLog({ step: "Tag", output: String(e), success: false }); }
  };

  if (!repo) return <div className="empty-state">Select a repository.</div>;

  return (
    <div className="generic-view">
      <div><h2>Tag Management</h2><p>{tags.length} tags</p></div>
      <div className="tag-form">
        <input value={name} onChange={e=>setName(e.target.value)} placeholder="Tag name (e.g. v1.0.0)" />
        <input value={tagMsg} onChange={e=>setTagMsg(e.target.value)} placeholder="Annotation message (optional — leave empty for lightweight)" />
        <button className="btn-primary" onClick={create} disabled={!name.trim()}>{I.plus} Create Tag</button>
      </div>
      {tags.length===0 && <div className="empty-state">No tags.</div>}
      {tags.map(t=>(
        <div key={t.name} className="list-item">
          <div className="list-item-info">
            <span className="list-item-title">{t.name}</span>
            <span className="list-item-sub">{t.commit}</span>
          </div>
          <div className="list-item-actions">
            <button className="btn-sm" onClick={()=>push(t.name)}>{I.upload} Push</button>
            <button className="btn-sm danger" onClick={()=>del(t.name)}>{I.trash}</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── ReposView ────────────────────────────────────────────────────────────
function ReposView({ repo, recentRepos, onSelectRepo, onLog }) {
  const [pinned, setPinned] = useState(() => ls.get("pinned_repos", []));
  const [selected, setSelected] = useState([]);
  const [batchMsg, setBatchMsg] = useState("");
  const [batchStatus, setBatchStatus] = useState({});

  // Caching states
  const [cloudRepos, setCloudRepos] = useState([]);
  const [search, setSearch] = useState("");
  const [providerFilter, setProviderFilter] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("");
  const [permissionFilter, setPermissionFilter] = useState("");
  const [groupFilter, setGroupFilter] = useState("");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [cloningRepoId, setCloningRepoId] = useState(null);
  const [groups, setGroups] = useState([]);

  // Local repository pin toggle
  const togglePin = (path) => {
    const updated = pinned.includes(path) ? pinned.filter(p=>p!==path) : [...pinned, path];
    setPinned(updated); ls.set("pinned_repos", updated);
  };

  const toggleSelect = (path) => setSelected(prev => prev.includes(path) ? prev.filter(p=>p!==path) : [...prev, path]);

  const pushAll = async () => {
    const msg = batchMsg.trim() || window.prompt("Commit message for batch push:") || "";
    if (!msg) return;
    for (const p of selected) {
      setBatchStatus(s=>({...s,[p]:"running"}));
      try {
        const results = await invoke("git_push", { path: p, message: msg, token: null });
        setBatchStatus(s=>({...s,[p]: results.every(r=>r.success) ? "ok" : "fail"}));
      } catch { setBatchStatus(s=>({...s,[p]:"fail"})); }
    }
  };

  // Sync / Caching functions
  const loadCloudRepos = useCallback(async () => {
    try {
      const res = await invoke("get_cached_repositories", {
        search: search || null,
        provider: providerFilter || null,
        visibility: visibilityFilter || null,
        group: groupFilter === "__none__" ? null : (groupFilter || null),
        favoritesOnly: favoritesOnly || null
      });
      // Handle the strict "None" group filter (SQLite returns Option<String> for repo_group)
      let filtered = res;
      if (groupFilter === "__none__") {
        filtered = res.filter(r => !r.repo_group);
      }
      if (permissionFilter) {
        filtered = filtered.filter(r => {
          const p = parsePermissions(r.permissions);
          if (permissionFilter === "admin") return p.admin || p.owner;
          if (permissionFilter === "owner") return p.owner;
          if (permissionFilter === "write") return p.write || p.admin || p.owner;
          if (permissionFilter === "read") return p.read && !p.write;
          return true;
        });
      }
      setCloudRepos(filtered);
    } catch (e) {
      console.error(e);
    }
  }, [search, providerFilter, visibilityFilter, permissionFilter, groupFilter, favoritesOnly]);

  const loadGroups = useCallback(async () => {
    try {
      const all = await invoke("get_cached_repositories", {});
      const uniqueGroups = [...new Set(all.map(r => r.repo_group).filter(Boolean))];
      setGroups(uniqueGroups);
    } catch {}
  }, []);

  useEffect(() => {
    loadCloudRepos();
  }, [loadCloudRepos]);

  useEffect(() => {
    loadGroups();
  }, [cloudRepos, loadGroups]);

  const handleSyncAll = async () => {
    setSyncing(true);
    try {
      const accounts = await invoke("get_accounts");
      if (accounts.length === 0) {
        alert("Please connect a Git account in Settings first to synchronize repositories.");
        return;
      }
      for (const acc of accounts) {
        await invoke("sync_repositories", { accountId: acc.id });
      }
      await loadCloudRepos();
      alert("All Git accounts synchronized successfully!");
    } catch (e) {
      alert("Sync failed: " + e);
    } finally {
      setSyncing(false);
    }
  };

  const handleToggleFavorite = async (repoId, currentStatus) => {
    try {
      await invoke("toggle_repo_favorite", { repoId, isFavorite: !currentStatus });
      await loadCloudRepos();
    } catch (e) {
      console.error(e);
    }
  };

  const handleSetGroup = async (repoId, groupName) => {
    let name = groupName;
    if (groupName === "__new__") {
      name = window.prompt("Enter new group name:");
      if (!name || !name.trim()) return;
      name = name.trim();
    } else if (groupName === "__none__") {
      name = null;
    }
    try {
      await invoke("update_repo_group", { repoId, group: name });
      await loadCloudRepos();
    } catch (e) {
      console.error(e);
    }
  };

  const handleCloneRepo = async (cloudRepo) => {
    try {
      const selectedPath = await open({ directory: true, multiple: false });
      if (!selectedPath) return;

      const targetPath = `${selectedPath}/${cloudRepo.name}`;
      setCloningRepoId(cloudRepo.id);
      
      onLog({ step: "Clone", output: `Cloning ${cloudRepo.full_name} into ${targetPath}...`, success: true });
      const msg = await invoke("clone_repository", { repoId: cloudRepo.id, targetPath });
      
      onLog({ step: "Clone", output: `✓ ${msg}`, success: true });
      alert(msg);
      // Auto open local repo
      await onSelectRepo(targetPath);
    } catch (e) {
      onLog({ step: "Clone", output: String(e), success: false });
      alert("Clone failed: " + e);
    } finally {
      setCloningRepoId(null);
    }
  };

  const sortedLocal = [...recentRepos].sort((a,b) => {
    const ap = pinned.includes(a), bp = pinned.includes(b);
    return ap===bp ? 0 : ap ? -1 : 1;
  });

  return (
    <div className="repos-view">
      {/* Search and Advanced Filters toolbar */}
      <div className="repos-filters-bar" style={{ display: "flex", gap: 10, flexWrap: "wrap", padding: "12px", background: "var(--bg-light)", borderRadius: 8, border: "1px solid var(--border)", marginBottom: 15 }}>
        <input 
          type="text" 
          value={search} 
          onChange={e=>setSearch(e.target.value)} 
          placeholder="Search repositories..." 
          style={{ flex: "2 1 200px", padding: "6px 12px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 12 }}
        />
        
        <select value={providerFilter} onChange={e=>setProviderFilter(e.target.value)} style={{ flex: "1 1 100px", padding: "6px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 12 }}>
          <option value="">All Providers</option>
          <option value="github">GitHub</option>
          <option value="gitlab">GitLab</option>
          <option value="bitbucket">Bitbucket</option>
        </select>

        <select value={visibilityFilter} onChange={e=>setVisibilityFilter(e.target.value)} style={{ flex: "1 1 100px", padding: "6px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 12 }}>
          <option value="">All Visibilities</option>
          <option value="public">Public</option>
          <option value="private">Private</option>
        </select>

        <select value={permissionFilter} onChange={e=>setPermissionFilter(e.target.value)} style={{ flex: "1 1 100px", padding: "6px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 12 }}>
          <option value="">All Access Levels</option>
          <option value="read">Read Only</option>
          <option value="write">Writable</option>
          <option value="admin">Administrator</option>
          <option value="owner">Owned</option>
        </select>

        <select value={groupFilter} onChange={e=>setGroupFilter(e.target.value)} style={{ flex: "1 1 100px", padding: "6px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)", fontSize: 12 }}>
          <option value="">All Groups</option>
          <option value="__none__">Ungrouped</option>
          {groups.map(g => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>

        <button 
          className={`btn-sm ${favoritesOnly ? "active" : ""}`} 
          onClick={() => setFavoritesOnly(!favoritesOnly)}
          style={{ padding: "6px 12px", fontSize: 12 }}
        >
          {favoritesOnly ? "★ Starred Only" : "☆ Show Starred"}
        </button>

        <button 
          className="btn-sm active" 
          onClick={handleSyncAll}
          disabled={syncing}
          style={{ padding: "6px 12px", fontSize: 12, marginLeft: "auto" }}
        >
          {syncing ? "Syncing..." : "Sync Metadata"}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr", gap: 20 }}>
        {/* Local Workspaces Section */}
        <div>
          <div className="repos-header" style={{ marginBottom: 10 }}>
            <h3>Local Workspaces</h3>
            <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{recentRepos.length} configured paths</p>
          </div>
          {selected.length>0 && (
            <div className="batch-actions" style={{ marginBottom: 10, display: "flex", gap: 6, alignItems: "center" }}>
              <span style={{ fontSize: 11 }}>{selected.length} selected</span>
              <input value={batchMsg} onChange={e=>setBatchMsg(e.target.value)} placeholder="Commit message…" style={{flex:1,padding:"4px 8px",fontSize:11, borderRadius:4, background:"var(--bg-light)", border:"1px solid var(--border)", color:"var(--text)"}} />
              <button className="btn-sm active" onClick={pushAll}>{I.upload} Push</button>
              <button className="btn-sm" onClick={()=>setSelected([])}>Clear</button>
            </div>
          )}
          {sortedLocal.length===0 && <div className="empty-state" style={{ padding: 20, textAlign: "center", border: "1px dashed var(--border)", borderRadius: 6, color: "var(--text-muted)" }}>No local workspaces configured. Open a repository folder in the sidebar.</div>}
          <div className="repo-list" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {sortedLocal.map(path=>{
              const isActive = path===repo;
              const isPinned = pinned.includes(path);
              const bst = batchStatus[path];
              return (
                <div key={path} className={`repo-card ${isActive?"active":""}`} onClick={()=>onSelectRepo(path)} style={{ display: "flex", alignItems: "center", padding: "10px 12px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg-light)", cursor: "pointer", transition: "all 0.2s" }}>
                  <input type="checkbox" className="repo-card-check" checked={selected.includes(path)} onClick={e=>e.stopPropagation()} onChange={()=>toggleSelect(path)} style={{ marginRight: 10 }} />
                  <div className="repo-card-left" style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0 }}>
                    <span className="repo-icon">{I.repos}</span>
                    <div className="repo-card-info" style={{ minWidth: 0 }}>
                      <div className="repo-card-name" style={{ fontWeight: 600, fontSize: 13, textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{getFolderName(path)}</div>
                      <div className="repo-card-path" style={{ fontSize: 10, color: "var(--text-muted)", textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{path}</div>
                    </div>
                  </div>
                  <div className="repo-card-right" style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    {bst && <span className={`chip ${bst==="ok"?"chip-ok":bst==="running"?"chip-info":"chip-red"}`} style={{ fontSize: 9 }}>{bst}</span>}
                    {isActive && <span className="chip chip-active" style={{ fontSize: 9 }}>active</span>}
                    <button className={`star-btn ${isPinned?"active":""}`} onClick={e=>{e.stopPropagation();togglePin(path);}} title={isPinned?"Unpin":"Pin"} style={{ background: "none", border: "none", cursor: "pointer", color: isPinned ? "var(--primary)" : "var(--text-muted)" }}>
                      {isPinned?I.star:I.starO}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Cloud Repositories Section */}
        <div>
          <div className="repos-header" style={{ marginBottom: 10 }}>
            <h3>Git Providers Cloud Caches</h3>
            <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{cloudRepos.length} discovered metadata records</p>
          </div>
          {cloudRepos.length===0 && <div className="empty-state" style={{ padding: 20, textAlign: "center", border: "1px dashed var(--border)", borderRadius: 6, color: "var(--text-muted)" }}>No synced cloud repositories found matching filters. Click "Sync Metadata" or connect accounts.</div>}
          <div className="repo-list" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {cloudRepos.map(r=>{
              const isCloned = recentRepos.some(p => p.endsWith("/" + r.name) || p.endsWith("\\" + r.name));
              return (
                <div key={r.id} className="repo-card" style={{ display: "flex", flexDirection: "column", padding: "12px", border: "1px solid var(--border)", borderRadius: 6, background: "var(--bg-light)", gap: 6 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10 }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", minWidth: 0 }}>
                      <span className="repo-icon" style={{ color: "var(--primary)" }}>{I.repos}</span>
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                          <span style={{ fontWeight: 600, fontSize: 13, textOverflow: "ellipsis", overflow: "hidden", whiteSpace: "nowrap" }}>{r.name}</span>
                          <span className="chip" style={{ fontSize: 9, textTransform: "uppercase" }}>{r.visibility}</span>
                          <span className={`chip ${parsePermissions(r.permissions).write ? "chip-ok" : "chip-mute"}`} style={{ fontSize: 9 }}>{parsePermissions(r.permissions).label}</span>
                          {r.repo_group && <span className="chip chip-info" style={{ fontSize: 9, background: "rgba(168,85,247,0.15)", color: "#c084fc" }}>{r.repo_group}</span>}
                        </div>
                        <div style={{ fontSize: 10, color: "var(--text-muted)" }}>{r.full_name}</div>
                      </div>
                    </div>
                    
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <button 
                        onClick={() => handleToggleFavorite(r.id, r.is_favorite)}
                        style={{ background: "none", border: "none", cursor: "pointer", color: r.is_favorite ? "var(--primary)" : "var(--text-muted)", fontSize: 14 }}
                      >
                        {r.is_favorite ? "★" : "☆"}
                      </button>
                    </div>
                  </div>

                  {r.description && <div style={{ fontSize: 11, color: "var(--text-muted)", margin: "4px 0" }}>{r.description}</div>}

                  {/* Metadata Row */}
                  <div style={{ display: "flex", gap: 12, fontSize: 10, color: "var(--text-muted)", flexWrap: "wrap" }}>
                    {r.language && <span>● {r.language}</span>}
                    {r.size > 0 && <span>{(r.size / 1024).toFixed(1)} MB</span>}
                    <span>Branch: {r.default_branch}</span>
                    <span style={{ textTransform: "capitalize" }}>Provider: {r.account_id ? r.account_id.split("_")[0] || "" : ""}</span>
                  </div>

                  {/* Actions & Folder Group Manager */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 6, paddingTop: 6, borderTop: "1px solid var(--border)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 10, color: "var(--text-muted)" }}>Group:</span>
                      <select 
                        value={r.repo_group || ""} 
                        onChange={e => handleSetGroup(r.id, e.target.value)}
                        style={{ padding: "2px 6px", fontSize: 10, borderRadius: 4, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}
                      >
                        <option value="__none__">None</option>
                        {groups.map(g => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                        <option value="__new__">+ New Group...</option>
                      </select>
                    </div>

                    <button 
                      className="btn-sm" 
                      onClick={() => handleCloneRepo(r)}
                      disabled={cloningRepoId === r.id}
                      style={{ padding: "4px 10px", fontSize: 11 }}
                    >
                      {cloningRepoId === r.id ? "Cloning..." : isCloned ? "Clone Again" : "Clone Locally"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── HooksView ────────────────────────────────────────────────────────────
const HOOK_NAMES = ["pre-commit","pre-push","commit-msg","post-commit","post-merge"];

function HooksView({ repo, onLog }) {
  const [hooks, setHooks] = useState([]);
  const [active, setActive] = useState("pre-commit");
  const [content, setContent] = useState("");

  const load = useCallback(async () => {
    if (!repo) return;
    try { const list = await invoke("list_hooks", { path: repo }); setHooks(list); }
    catch {}
  }, [repo]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    const h = hooks.find(h=>h.name===active);
    setContent(h?.content || "#!/bin/sh\n# " + active + " hook\n");
  }, [active, hooks]);

  const save = async () => {
    try { await invoke("save_hook", { path: repo, hookName: active, content }); onLog({ step: "Hooks", output: `✓ Saved ${active}`, success: true }); await load(); }
    catch (e) { onLog({ step: "Hooks", output: String(e), success: false }); }
  };

  const del = async () => {
    try { await invoke("delete_hook", { path: repo, hookName: active }); onLog({ step: "Hooks", output: `✓ Deleted ${active}`, success: true }); await load(); }
    catch (e) { onLog({ step: "Hooks", output: String(e), success: false }); }
  };

  if (!repo) return <div className="empty-state">Select a repository.</div>;

  return (
    <div className="hooks-layout">
      <div className="hooks-sidebar">
        <div style={{fontSize:11,fontWeight:700,textTransform:"uppercase",letterSpacing:"0.06em",color:"var(--text-muted)",padding:"4px 12px 8px"}}>Git Hooks</div>
        {HOOK_NAMES.map(n=>{
          const h = hooks.find(h=>h.name===n);
          return (
            <div key={n} className={`hook-item ${active===n?"active":""}`} onClick={()=>setActive(n)}>
              <div className="hook-item-name">{n}</div>
              <div className={`hook-item-status ${h?.exists?"exists":""}`}>{h?.exists?"● active":"○ inactive"}</div>
            </div>
          );
        })}
      </div>
      <div className="hook-editor">
        <div style={{fontSize:13,fontWeight:600,color:"var(--text)"}}>{active}</div>
        <textarea value={content} onChange={e=>setContent(e.target.value)} spellCheck={false} />
        <div className="hook-editor-actions">
          <button className="btn-primary" onClick={save}>{I.check} Save Hook</button>
          <button className="btn-sm danger" onClick={del}>{I.trash} Delete</button>
        </div>
      </div>
    </div>
  );
}

// ─── SubmodulesView ───────────────────────────────────────────────────────
function SubmodulesView({ repo, onLog }) {
  const [subs, setSubs] = useState([]);

  const load = useCallback(async () => {
    if (!repo) return;
    try { setSubs(await invoke("list_submodules", { path: repo })); } catch {}
  }, [repo]);

  useEffect(() => { load(); }, [load]);

  const act = async (fn, label) => {
    try { await fn(); onLog({ step: "Submodules", output: `✓ ${label}`, success: true }); await load(); }
    catch (e) { onLog({ step: "Submodules", output: String(e), success: false }); }
  };

  if (!repo) return <div className="empty-state">Select a repository.</div>;

  return (
    <div className="generic-view">
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div><h2>Submodules</h2><p>{subs.length} submodule(s)</p></div>
        <div style={{display:"flex",gap:6}}>
          <button className="btn-sm" onClick={()=>act(()=>invoke("init_submodules",{path:repo}),"Initialized all")}>Init All</button>
          <button className="btn-sm" onClick={()=>act(()=>invoke("update_submodules",{path:repo}),"Updated all")}>Update All</button>
        </div>
      </div>
      {subs.length===0 && <div className="empty-state">No submodules.</div>}
      {subs.map(s=>(
        <div key={s.path} className="submodule-item">
          <div>
            <div className="submodule-name">{s.name}</div>
            <div className="submodule-path">{s.path}</div>
            <div className="submodule-status">{s.status}</div>
          </div>
          <div style={{display:"flex",gap:6}}>
            <button className="btn-sm" onClick={()=>act(()=>invoke("init_submodules",{path:repo}),"Initialized")}>Init</button>
            <button className="btn-sm" onClick={()=>act(()=>invoke("update_submodules",{path:repo}),"Updated")}>Update</button>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── IntegrationsView ─────────────────────────────────────────────────────
function IntegrationsView({ repo, onLog }) {
  const [slackUrl, setSlackUrl] = useState(() => ls.get("slack_webhook",""));
  const [discordUrl, setDiscordUrl] = useState(() => ls.get("discord_webhook",""));
  const [ghToken, setGhToken] = useState(() => ls.get("gh_ci_token",""));
  const [ciRuns, setCiRuns] = useState([]);
  const [ciLoading, setCiLoading] = useState(false);
  const [prUrl, setPrUrl] = useState("");
  const [branch, setBranch] = useState("");
  const [remote, setRemote] = useState("");

  useEffect(() => {
    if (!repo) return;
    invoke("get_git_remote", { path: repo }).then(r => { if (r) setRemote(r); }).catch(()=>{});
    invoke("list_branches", { path: repo }).then(bs => setBranch(bs.find(b=>b.current)?.name||"")).catch(()=>{});
  }, [repo]);

  useEffect(() => {
    if (!remote || !branch) return;
    const m = remote.match(/github\.com[:/]([^/]+)\/([^/.]+)/);
    if (m) setPrUrl(`https://github.com/${m[1]}/${m[2]}/compare/main...${branch}`);
  }, [remote, branch]);

  const testWebhook = async (url, type) => {
    if (!url) return;
    try {
      const body = type==="slack"
        ? JSON.stringify({text:`🚀 Test from Git Push Studio — ${new Date().toLocaleString()}`})
        : JSON.stringify({content:`🚀 Test from Git Push Studio — ${new Date().toLocaleString()}`});
      await fetch(url, { method:"POST", headers:{"Content-Type":"application/json"}, body });
      onLog({ step: type, output: "✓ Test message sent", success: true });
    } catch (e) { onLog({ step: type, output: String(e), success: false }); }
  };

  const checkCI = async () => {
    const m = remote.match(/github\.com[:/]([^/]+)\/([^/.]+)/);
    if (!m) { onLog({ step:"CI", output:"No GitHub remote detected", success:false }); return; }
    setCiLoading(true);
    try {
      const r = await fetch(`https://api.github.com/repos/${m[1]}/${m[2]}/actions/runs?branch=${branch}&per_page=5`, {
        headers: ghToken ? { Authorization: `Bearer ${ghToken}` } : {}
      });
      const data = await r.json();
      setCiRuns(data.workflow_runs || []);
    } catch (e) { onLog({ step:"CI", output:String(e), success:false }); }
    finally { setCiLoading(false); }
  };

  const openUrl = (url) => { invoke("open_in_editor", { path: url, editor: "browser" }).catch(()=>window.open(url,"_blank")); };

  const ciStatusChip = (s, c) => {
    if (c==="success") return <span className="chip chip-ok">{s}</span>;
    if (c==="failure") return <span className="chip chip-red">{s}</span>;
    return <span className="chip chip-warn">{s}</span>;
  };

  return (
    <div className="integrations-view">
      <div className="integrations-header"><h2>Integrations</h2><p>Editors, webhooks, CI/CD, and GitHub</p></div>
      <div className="integrations-body">

        <div className="integration-section">
          <div className="integration-section-title">Editors</div>
          <div className="editor-btns">
            <button className="editor-btn" onClick={()=>invoke("open_in_vscode",{path:repo}).catch(()=>invoke("open_in_editor",{path:repo,editor:"vscode"}))} disabled={!repo}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9l6 3-6 3V9z"/></svg>
              VS Code
            </button>
            <button className="editor-btn" onClick={()=>invoke("open_in_editor",{path:repo,editor:"cursor"}).catch(()=>{})} disabled={!repo}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/></svg>
              Cursor
            </button>
            <button className="editor-btn" onClick={()=>invoke("open_in_editor",{path:repo,editor:"windsurf"}).catch(()=>{})} disabled={!repo}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 18L12 4l9 14H3z"/></svg>
              Windsurf
            </button>
          </div>
        </div>

        <div className="integration-section">
          <div className="integration-section-title">Slack Webhook</div>
          <div className="webhook-row">
            <input value={slackUrl} onChange={e=>{setSlackUrl(e.target.value);ls.set("slack_webhook",e.target.value);}} placeholder="https://hooks.slack.com/services/…" />
            <button className="btn-sm" onClick={()=>testWebhook(slackUrl,"slack")}>Test</button>
          </div>
        </div>

        <div className="integration-section">
          <div className="integration-section-title">Discord Webhook</div>
          <div className="webhook-row">
            <input value={discordUrl} onChange={e=>{setDiscordUrl(e.target.value);ls.set("discord_webhook",e.target.value);}} placeholder="https://discord.com/api/webhooks/…" />
            <button className="btn-sm" onClick={()=>testWebhook(discordUrl,"discord")}>Test</button>
          </div>
        </div>

        <div className="integration-section">
          <div className="integration-section-title">GitHub Pull Request</div>
          {prUrl ? (
            <><div className="pr-url-box">{prUrl}</div>
            <button className="btn-sm" onClick={()=>openUrl(prUrl)}>{I.link} Open on GitHub</button></>
          ) : <div style={{fontSize:12,color:"var(--text-muted)"}}>Load a repo with a GitHub remote to generate a PR link.</div>}
        </div>

        <div className="integration-section">
          <div className="integration-section-title">CI/CD Status</div>
          <div className="webhook-row">
            <input value={ghToken} onChange={e=>{setGhToken(e.target.value);ls.set("gh_ci_token",e.target.value);}} placeholder="GitHub API token (optional for public repos)" type="password" />
            <button className="btn-sm" onClick={checkCI} disabled={ciLoading||!repo}>{ciLoading?<span className="spinner-sm"/>:"Check"}</button>
          </div>
          <div className="ci-runs">
            {ciRuns.map(r=>(
              <div key={r.id} className="ci-run">
                <div>
                  <div className="ci-run-info">{r.name} — {r.head_branch}</div>
                  <div className="ci-run-meta">{r.event} · {new Date(r.created_at).toLocaleString()}</div>
                </div>
                {ciStatusChip(r.status==="completed"?r.conclusion||r.status:r.status, r.conclusion||r.status)}
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── ConsoleView ──────────────────────────────────────────────────────────
function ConsoleView({ repo, logs, onClear }) {
  const consoleRef = useRef(null);
  useEffect(() => { if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight; }, [logs]);

  const exportLogs = async () => {
    try {
      const content = logs.map(l => `[${l.step}] ${l.success?"OK":"ERR"}\n${l.output||""}`).join("\n\n");
      const savePath = await open({ directory: false, multiple: false, defaultPath: "git-push-studio.log", save: true }).catch(()=>null);
      if (!savePath) return;
      await invoke("export_logs", { path: repo || ".", content });
    } catch (e) { console.error(e); }
  };

  return (
    <div className="console-view">
      <div className="console-view-header">
        <div><h2>Activity Console</h2><p>Real-time operation logs</p></div>
        <div className="console-view-actions">
          <button className="btn-sm" onClick={exportLogs}>{I.download} Export</button>
          <button className="btn-sm" onClick={onClear}>Clear</button>
        </div>
      </div>
      <div className="console-full" ref={consoleRef}>
        {logs.length===0 ? <span className="console-empty">No logs yet.</span> :
          logs.flatMap((log,i)=>{
            const lines = [];
            if (log.step) lines.push(<div key={`c${i}`} className="log-line cmd"><span className="log-n">{(i*2+1).toString().padStart(2,"0")}</span><span>$ {log.step}</span></div>);
            if (log.output?.trim()) log.output.split("\n").filter(Boolean).forEach((l,j)=>lines.push(
              <div key={`o${i}${j}`} className={`log-line ${log.success?"ok":"err"}`}><span className="log-n">{(i*2+2).toString().padStart(2,"0")}</span><span>{l}</span></div>
            ));
            return lines;
          })
        }
      </div>
    </div>
  );
}

// ─── SettingsView ─────────────────────────────────────────────────────────
function SettingsView({ theme, onThemeToggle, onAccountsChange }) {
  const [autoPull, setAutoPull] = useState(() => ls.get("auto_pull", false));
  const [accounts, setAccounts] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [newAcc, setNewAcc] = useState({ provider: "github", token: "" });
  const [loading, setLoading] = useState(false);
  const [syncingId, setSyncingId] = useState(null);

  const saveAutoPull = (v) => { setAutoPull(v); ls.set("auto_pull", v); };

  const loadAccounts = useCallback(async () => {
    try {
      const list = await invoke("get_accounts");
      setAccounts(list);
    } catch (e) {
      console.error("Failed to load accounts:", e);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  const handleAddAccount = async () => {
    if (!newAcc.token.trim()) return;
    setLoading(true);
    try {
      await invoke("save_auth_account", { provider: newAcc.provider, token: newAcc.token });
      await loadAccounts();
      if (onAccountsChange) onAccountsChange();
      setNewAcc({ provider: "github", token: "" });
      setShowAdd(false);
    } catch (e) {
      alert("Failed to add account: " + e);
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveAccount = async (id) => {
    if (!window.confirm("Are you sure you want to disconnect this account? All cached repository metadata and credentials in the Keychain will be permanently deleted.")) return;
    try {
      await invoke("disconnect_account", { accountId: id });
      await loadAccounts();
      if (onAccountsChange) onAccountsChange();
    } catch (e) {
      alert("Failed to disconnect account: " + e);
    }
  };

  const handleSyncAccount = async (id) => {
    setSyncingId(id);
    try {
      await invoke("sync_repositories", { accountId: id });
      alert("Account synchronized successfully!");
    } catch (e) {
      alert("Failed to sync account: " + e);
    } finally {
      setSyncingId(null);
    }
  };

  const exportSettings = async () => {
    const keys = ["commit_templates","pinned_repos","auto_pull","slack_webhook","discord_webhook","gh_ci_token"];
    const data = {};
    keys.forEach(k => { try { data[k] = JSON.parse(localStorage.getItem(k)||"null"); } catch {} });
    try { await invoke("export_logs", { path: ".", content: JSON.stringify(data, null, 2) }); }
    catch (e) { console.error(e); }
  };

  const importSettings = async () => {
    try {
      const file = await open({ directory: false, multiple: false, filters: [{ name:"JSON", extensions:["json"] }] });
      if (!file) return;
      const content = await invoke("get_file_diff", { path: ".", filePath: file }).catch(()=>"");
      const data = JSON.parse(content);
      Object.entries(data).forEach(([k,v]) => { if (v!==null) ls.set(k,v); });
      alert("Settings imported! Please reload.");
    } catch (e) { console.error(e); }
  };

  const SHORTCUTS = [["Deploy","⌘P"],["Branches","⌘B"],["Console","⌘K"],["Tags","⌘T"],["Settings","⌘,"]];

  return (
    <div className="settings-view">
      <div className="settings-header"><h2>Settings</h2><p>App preferences and configuration</p></div>
      <div className="settings-body">

        <div className="settings-section">
          <div className="settings-section-title">Appearance</div>
          <div className="setting-row">
            <div className="setting-row-info">
              <span className="setting-row-label">Theme</span>
              <span className="setting-row-desc">{theme==="dark"?"Dark mode":"Light mode"}</span>
            </div>
            <button className="btn-sm" onClick={onThemeToggle}>{theme==="dark"?I.sun:I.moon} Toggle</button>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-section-title">Repository</div>
          <div className="setting-row">
            <div className="setting-row-info">
              <span className="setting-row-label">Auto-pull on open</span>
              <span className="setting-row-desc">Automatically pull latest changes when opening a repo</span>
            </div>
            <label className="toggle-switch">
              <input type="checkbox" checked={autoPull} onChange={e=>saveAutoPull(e.target.checked)} />
              <span className="toggle-track"/>
            </label>
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-section-title">Keyboard Shortcuts</div>
          <div className="kbd-grid">
            {SHORTCUTS.map(([label, combo]) => (
              <div key={label} className="kbd-row">
                <span className="kbd-label">{label}</span>
                <span className="kbd-combo">{combo}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-section-title">
            Connected Git Accounts
            <button className="btn-sm" style={{marginLeft:"auto"}} onClick={()=>setShowAdd(!showAdd)} disabled={loading}>{I.plus} Add Account</button>
          </div>
          {showAdd && (
            <div className="add-account-form" style={{ display: "flex", flexDirection: "column", gap: 10, padding: "12px", background: "var(--bg-light)", borderRadius: 8, border: "1px solid var(--border)", marginBottom: 15 }}>
              <div style={{ display: "flex", gap: 10 }}>
                <select value={newAcc.provider} onChange={e=>setNewAcc({...newAcc,provider:e.target.value})} style={{ flex: 1, padding: "6px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}>
                  <option value="github">GitHub</option>
                  <option value="gitlab">GitLab</option>
                  <option value="bitbucket">Bitbucket</option>
                </select>
                <input 
                  type="password" 
                  value={newAcc.token} 
                  onChange={e=>setNewAcc({...newAcc,token:e.target.value})} 
                  placeholder="Personal Access Token / PAT" 
                  disabled={loading}
                  style={{ flex: 2, padding: "6px", borderRadius: 4, background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}
                />
              </div>
              <button className="btn-primary" onClick={handleAddAccount} disabled={loading} style={{ alignSelf: "flex-end" }}>
                {loading ? "Authenticating..." : "Save Account"}
              </button>
            </div>
          )}
          <div className="account-list-settings">
            {accounts.length===0 && <div style={{fontSize:12,color:"var(--text-muted)"}}>No Git accounts configured. Connect an account to sync metadata.</div>}
            {accounts.map((a)=>(
              <div key={a.id} className="account-settings-item" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 12px", borderBottom: "1px solid var(--border)" }}>
                <div className="account-settings-info" style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  {a.avatar_url ? (
                    <img src={a.avatar_url} alt={a.username} style={{ width: 28, height: 28, borderRadius: "50%" }} />
                  ) : (
                    <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--primary)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: "bold" }}>
                      {a.username.slice(0,2).toUpperCase()}
                    </div>
                  )}
                  <div style={{ display: "flex", flexDirection: "column" }}>
                    <span className="account-settings-name" style={{ fontWeight: 600, fontSize: 13 }}>{a.display_name || a.username}</span>
                    <span className="account-settings-sub" style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "capitalize" }}>{a.provider} ({a.username})</span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button className="btn-sm" onClick={()=>handleSyncAccount(a.id)} disabled={syncingId === a.id}>
                    {syncingId === a.id ? "Syncing..." : "Sync"}
                  </button>
                  <button className="btn-icon danger" onClick={()=>handleRemoveAccount(a.id)}>{I.trash}</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="settings-section">
          <div className="settings-section-title">Cloud Backup</div>
          <div style={{fontSize:12,color:"var(--text-muted)",marginBottom:8}}>Export or import all app settings as JSON.</div>
          <div className="backup-actions">
            <button className="btn-sm" onClick={exportSettings}>{I.download} Export Settings</button>
            <button className="btn-sm" onClick={importSettings}>{I.upload} Import Settings</button>
          </div>
        </div>

      </div>
    </div>
  );
}

// ─── AboutView ────────────────────────────────────────────────────────────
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
        <p>Git Push Studio is a modern desktop application that streamlines Git workflows through an intuitive interface. Built for developers, agencies, and teams who value efficiency.</p>
      </div>
      <div className="about-section">
        <h3>Features</h3>
        <ul>
          <li>One-click deploy pipeline (add → commit → push)</li>
          <li>Branch management, stash, tags, submodules</li>
          <li>Commit history with search</li>
          <li>Git hooks editor</li>
          <li>Integrations: VS Code, Slack, Discord, GitHub CI</li>
          <li>Multi-account support</li>
        </ul>
      </div>
      <div className="about-section">
        <h3>Technology Stack</h3>
        <div className="tech-grid">
          {["React","TypeScript","Tauri","Rust"].map(t=><span key={t} className="tech-badge">{t}</span>)}
        </div>
      </div>
      <div className="about-section">
        <h3>Developer</h3>
        <p><strong>Trendloom Studio</strong></p>
        <p>Lead Developer: Ajit Waghare</p>
        <p>© 2026 Trendloom Studio. All rights reserved.</p>
        <p className="about-legal">Unauthorized copying, modification, or distribution is prohibited.</p>
      </div>
    </div>
  );
}

// ─── ContactView ──────────────────────────────────────────────────────────
function ContactView() {
  return (
    <div className="contact-view">
      <div className="contact-header"><h2>Contact & Support</h2><p>Get in touch with Trendloom Studio</p></div>
      <div className="contact-cards">
        {[
          { icon: I.mail, title: "Email", href: "mailto:ajit@trendloom.in", label: "ajit@trendloom.in" },
          { icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.21 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>, title: "Phone", href: "tel:+918108046050", label: "+91 8108046050" },
          { icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>, title: "Website", href: "https://trendloom.in", label: "trendloom.in" },
        ].map(c => (
          <div key={c.title} className="contact-card">
            <div className="contact-icon">{c.icon}</div>
            <h3>{c.title}</h3>
            <a href={c.href} target="_blank" rel="noopener noreferrer">{c.label}</a>
          </div>
        ))}
      </div>
      <div className="contact-section">
        <h3>Technical Support</h3>
        <p>For bug reports or feature requests, email us with your system details and Git Push Studio version.</p>
      </div>
      <div className="contact-section">
        <h3>Business Inquiries</h3>
        <p>For licensing, partnerships, or custom development, reach out directly.</p>
      </div>
    </div>
  );
}

// ─── LoginView ────────────────────────────────────────────────────────────
// ─── AuthView (Application Level) ──────────────────────────────────────────
function AuthView({ onAuthSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const command = isLogin ? "login_user" : "register_user";
      const user = await invoke(command, { email, password });
      onAuthSuccess(user);
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-glow-left" />
      <div className="login-glow-right" />
      
      <div className="login-card" style={{ maxWidth: 400 }}>
        <div className="login-logo-row" style={{ marginBottom: 30 }}>
          <div className="login-logo-mark" style={{ background: "var(--primary-gradient)", color: "#fff" }}>{I.logo}</div>
          <div>
            <h1 className="login-logo-name" style={{ fontSize: 22 }}>Git Push Studio</h1>
            <p className="login-logo-tagline">Primary Application Account</p>
          </div>
        </div>

        <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>
          {isLogin ? "Sign In" : "Create Account"}
        </h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 24 }}>
          {isLogin ? "Access your studio workspace and connected providers." : "Start your local-first Git automation journey."}
        </p>

        {error && <div className="login-error-banner" style={{ marginBottom: 16 }}>{error}</div>}

        <form className="login-form" onSubmit={handleSubmit}>
          <div className="login-field">
            <label>Email Address</label>
            <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" required autoFocus />
          </div>
          <div className="login-field">
            <label>Password</label>
            <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
          </div>

          <button className="login-btn-primary" type="submit" disabled={loading}>
            {loading ? <div className="spinner-sm" style={{ marginRight: 8 }} /> : null}
            {isLogin ? "Login" : "Register"}
          </button>
        </form>

        <div style={{ marginTop: 20, textAlign: "center", fontSize: 13, color: "var(--text-dim)" }}>
          {isLogin ? "New to the Studio?" : "Already have an account?"}
          <button 
            onClick={() => { setIsLogin(!isLogin); setError(""); }}
            style={{ background: "none", border: "none", color: "var(--primary)", fontWeight: 600, marginLeft: 6, cursor: "pointer" }}
          >
            {isLogin ? "Create Account" : "Login Instead"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── OnboardingView ───────────────────────────────────────────────────────
function OnboardingView({ onLogin }) {
  const [step, setStep] = useState("welcome"); // welcome, auth, sync, done
  const [provider, setProvider] = useState("github");
  const [token, setToken] = useState("");
  const [error, setError] = useState("");
  const [syncSteps, setSyncSteps] = useState([]);
  const [userProfile, setUserProfile] = useState(null);

  useEffect(() => {
    if (typeof window !== "undefined" && !window.__TAURI_INTERNALS__) {
      setError("Desktop environment not detected. Please run Git Push Studio via 'npm run tauri dev'.");
    }
  }, []);

  const updateSyncStep = (id, status) => {
    setSyncSteps(prev => prev.map(s => s.id === id ? { ...s, status } : s));
  };

  const handleStartAuth = () => {
    setStep("auth");
  };

  const handleAuthBack = () => {
    setStep("welcome");
    setError("");
  };

  const handleGitAuth = async (e) => {
    if (e) e.preventDefault();
    if (!token.trim()) {
      setError("Please enter your Personal Access Token.");
      return;
    }
    setError("");
    setStep("sync");
    
    setSyncSteps([
      { id: 1, text: "Verifying account access...", status: "active" },
      { id: 2, text: "Synchronizing repository metadata...", status: "pending" },
      { id: 3, text: "Creating local user workspace...", status: "pending" },
      { id: 4, text: "Finalizing setup...", status: "pending" },
    ]);

    try {
      // Environment check
      if (typeof window !== "undefined" && !window.__TAURI_INTERNALS__) {
        throw new Error("Tauri bridge not found. Please ensure the app is running as a desktop application (npm run tauri dev).");
      }

      // Step 1: Verify & Save Account
      const profile = await invoke("save_auth_account", { provider, token });
      setUserProfile(profile);
      updateSyncStep(1, "done");

      updateSyncStep(2, "active");
      await new Promise(r => setTimeout(r, 1500));
      updateSyncStep(2, "done");

      updateSyncStep(3, "active");
      ls.set("auth_user", profile);
      if (!ls.get("recent_repos", null)) ls.set("recent_repos", []);
      if (!ls.get("pinned_repos", null)) ls.set("pinned_repos", []);
      await new Promise(r => setTimeout(r, 1000));
      updateSyncStep(3, "done");

      updateSyncStep(4, "active");
      await new Promise(r => setTimeout(r, 800));
      updateSyncStep(4, "done");

      setStep("done");
    } catch (err) {
      setSyncSteps(prev => prev.map(s => s.status === "active" ? { ...s, status: "fail" } : s));
      setError(String(err));
    }
  };

  const handleFinish = () => {
    onLogin(userProfile);
  };

  return (
    <div className="login-screen">
      <div className="login-glow-left" />
      <div className="login-glow-right" />
      
      <div className="login-card" style={{ maxWidth: step === "welcome" ? 480 : 420, transition: "max-width 0.3s ease" }}>
        <div className="login-logo-row" style={{ marginBottom: 30 }}>
          <div className="login-logo-mark" style={{ background: "var(--primary-gradient)", color: "#fff" }}>{I.logo}</div>
          <div>
            <h1 className="login-logo-name" style={{ fontSize: 22, letterSpacing: "-0.02em" }}>Git Push Studio</h1>
            <p className="login-logo-tagline" style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Professional Git Automation</p>
          </div>
        </div>

        {step === "welcome" && (
          <div className="onboarding-welcome animate-in">
            {error && (
              <div className="login-error-banner" style={{ marginBottom: 20 }}>
                {error}
              </div>
            )}
            <div style={{ marginBottom: 24 }}>
              <h2 style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 10 }}>Welcome to the Studio</h2>
              <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: "1.6" }}>
                Git Push Studio is your local-first command center for professional Git workflows. 
                To get started, we need to securely connect your Git provider.
              </p>
            </div>
            
            <div className="onboarding-features" style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
              {[
                { icon: "🔒", title: "Secure Storage", desc: "Credentials stay in your macOS Keychain." },
                { icon: "🚀", title: "Local-First", desc: "Your data never leaves your machine." },
                { icon: "📦", title: "Auto-Sync", desc: "Metadata is cached for instant access." },
              ].map(f => (
                <div key={f.title} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ fontSize: 18 }}>{f.icon}</div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--text)" }}>{f.title}</div>
                    <div style={{ fontSize: 11, color: "var(--text-dim)" }}>{f.desc}</div>
                  </div>
                </div>
              ))}
            </div>

            <button className="login-btn-primary" onClick={handleStartAuth}>
              {I.user} Get Started
            </button>
            <p style={{ textAlign: "center", fontSize: 11, color: "var(--text-dim)", marginTop: 16 }}>
              GitHub is the primary provider for V1.0
            </p>
          </div>
        )}

        {step === "auth" && (
          <div className="onboarding-auth animate-in">
            <button onClick={handleAuthBack} style={{ background: "none", border: "none", color: "var(--text-muted)", fontSize: 11, cursor: "pointer", display: "flex", alignItems: "center", gap: 4, marginBottom: 16, padding: 0 }}>
              ← Back to Welcome
            </button>

            <div style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>Connect GitHub Account</h2>
              <p style={{ fontSize: 12, color: "var(--text-muted)", lineHeight: "1.5" }}>
                Sign in using a Personal Access Token (PAT). This grants the application permissions to manage your repositories locally.
              </p>
            </div>

            {error && (
              <div className="login-error-banner" style={{ marginBottom: 16 }}>
                {error}
              </div>
            )}

            <form className="login-form" onSubmit={handleGitAuth}>
              <div className="login-field">
                <label>Git Provider</label>
                <select value={provider} onChange={e => setProvider(e.target.value)}>
                  <option value="github">GitHub</option>
                  <option value="gitlab">GitLab</option>
                  <option value="bitbucket">Bitbucket</option>
                </select>
              </div>

              <div className="login-field">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <label>Access Token</label>
                  <a 
                    href={provider === "github" ? "https://github.com/settings/tokens/new?scopes=repo,read:org" : "https://trendloom.in/help/pat"} 
                    target="_blank" 
                    rel="noreferrer"
                    style={{ fontSize: 11, color: "var(--primary)" }}
                  >
                    Generate
                  </a>
                </div>
                <input 
                  type="password" 
                  value={token} 
                  onChange={e => setToken(e.target.value)} 
                  placeholder={provider === "github" ? "ghp_..." : "Enter your token"}
                  autoFocus
                />
              </div>

              <button className="login-btn-primary" type="submit">
                Connect & Synchronize
              </button>
            </form>
          </div>
        )}

        {step === "sync" && (
          <div className="onboarding-sync animate-in">
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>Initial Setup</h2>
              <p style={{ fontSize: 12, color: "var(--text-muted)" }}>Initializing your local workspace and syncing metadata.</p>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {syncSteps.map(s => {
                const isActive = s.status === "active";
                const isDone = s.status === "done";
                const isFail = s.status === "fail";
                return (
                  <div key={s.id} style={{ 
                    display: "flex", 
                    alignItems: "center", 
                    gap: 12, 
                    padding: "10px 14px", 
                    borderRadius: 8, 
                    background: isActive ? "rgba(168, 85, 247, 0.08)" : "transparent", 
                    border: isActive ? "1px solid rgba(168, 85, 247, 0.15)" : "1px solid transparent",
                    transition: "all 0.3s ease"
                  }}>
                    <div style={{ width: 18, height: 18, display: "flex", alignItems: "center", justifyContent: "center" }}>
                      {isDone && <span style={{ color: "var(--green)", fontSize: 16 }}>✓</span>}
                      {isActive && <div className="spinner-sm" />}
                      {isFail && <span style={{ color: "var(--red)", fontSize: 16 }}>✗</span>}
                      {s.status === "pending" && <div style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--text-dim)" }} />}
                    </div>
                    <span style={{ fontSize: 13, fontWeight: isActive ? 600 : 400, color: isDone ? "var(--text)" : isActive ? "var(--text)" : "var(--text-muted)" }}>
                      {s.text}
                    </span>
                  </div>
                );
              })}
            </div>

            {error && (
              <div style={{ marginTop: 20 }}>
                <div className="login-error-banner" style={{ marginBottom: 12 }}>{error}</div>
                <button className="login-btn-guest" onClick={() => setStep("auth")}>Try Again</button>
              </div>
            )}
          </div>
        )}

        {step === "done" && (
          <div className="onboarding-done animate-in" style={{ textAlign: "center" }}>
            <div style={{ 
              width: 60, 
              height: 60, 
              borderRadius: "50%", 
              background: "var(--green-bg)", 
              color: "var(--green)", 
              display: "flex", 
              alignItems: "center", 
              justifyContent: "center",
              fontSize: 32,
              margin: "0 auto 20px"
            }}>
              ✓
            </div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: "var(--text)", marginBottom: 10 }}>Workspace Ready!</h2>
            <p style={{ fontSize: 13, color: "var(--text-muted)", lineHeight: "1.6", marginBottom: 24 }}>
              Your account has been connected and your repository metadata is now synchronized locally.
            </p>
            
            <div style={{ 
              background: "var(--bg-input)", 
              border: "1px solid var(--border)", 
              borderRadius: 8, 
              padding: "12px 16px", 
              display: "flex", 
              alignItems: "center", 
              gap: 12, 
              textAlign: "left",
              marginBottom: 24
            }}>
              {userProfile?.avatar_url ? (
                <img src={userProfile.avatar_url} alt="" style={{ width: 32, height: 32, borderRadius: "50%" }} />
              ) : (
                <div style={{ width: 32, height: 32, borderRadius: "50%", background: "var(--blue)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700 }}>{userProfile?.username?.[0]?.toUpperCase()}</div>
              )}
              <div>
                <div style={{ fontSize: 13, fontWeight: 700 }}>{userProfile?.display_name || userProfile?.username}</div>
                <div style={{ fontSize: 11, color: "var(--text-muted)" }}>{userProfile?.username} · {provider}</div>
              </div>
            </div>

            <button className="login-btn-primary" onClick={handleFinish}>
              Enter Studio
            </button>
          </div>
        )}
      </div>
    </div>
  );
}


// ─── DashboardView ────────────────────────────────────────────────────────
function DashboardView({ repo, recentRepos, onSelectRepo, activeAccount, logs, onLog }) {
  const [recentCommits, setRecentCommits] = useState([]);
  const [branch, setBranch] = useState("");
  const [repoStatus, setRepoStatus] = useState(null);
  const [cachedRepo, setCachedRepo] = useState(null);
  const [loading, setLoading] = useState(false);

  const refreshDashboard = useCallback(async () => {
    if (!repo) return;
    setLoading(true);
    try {
      const st = await invoke("get_repo_status", { path: repo });
      setRepoStatus(st);
      const history = await invoke("get_commit_history", { path: repo, limit: 5 });
      setRecentCommits(history);
      const bs = await invoke("list_branches", { path: repo });
      setBranch(bs.find(b=>b.current)?.name || "");

      // Fetch cached metadata for permissions
      const allCached = await invoke("get_cached_repositories", {});
      const matched = allCached.find(r => {
        return repo.toLowerCase().endsWith(r.name.toLowerCase()) || (st.remote && st.remote.includes(r.full_name));
      });
      setCachedRepo(matched);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [repo]);

  useEffect(() => {
    refreshDashboard();
  }, [refreshDashboard]);

  if (!repo) {
    return (
      <div className="dashboard-empty select-repo-prompt">
        <div className="glow-effect" />
        <h2 style={{ fontSize: 22, fontWeight: 800, marginBottom: 8 }}>Welcome to Git Push Studio</h2>
        <p style={{ fontSize: 13, color: "var(--text-muted)", maxWidth: 400, margin: "0 auto 20px" }}>
          Select or open a Git repository from the sidebar to view your repository overview and status.
        </p>
      </div>
    );
  }

  return (
    <div className="dashboard-view">
      <div className="dashboard-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--border)", paddingBottom: 14 }}>
        <div>
          <h2>Dashboard</h2>
          <p className="setting-row-desc">Workspace overview for {getFolderName(repo)}</p>
        </div>
        <button className="btn-sm" onClick={refreshDashboard} disabled={loading}>
          {I.refresh} Sync Overview
        </button>
      </div>
      
      <div className="dashboard-grid">
        {/* Repo Status Card */}
        <div className="dashboard-card">
          <h3 className="card-title">Repository Status</h3>
          <div className="stats-list">
            <div className="stat-item">
              <span className="stat-label">Active Branch</span>
              <span className="stat-val branch-name">{branch || "None"}</span>
            </div>
            {cachedRepo && (
              <div className="stat-item">
                <span className="stat-label">Access Level</span>
                <span className={`stat-val ${parsePermissions(cachedRepo.permissions).write ? "chip-ok" : ""}`} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 4, background: "var(--bg-hover)" }}>
                  {parsePermissions(cachedRepo.permissions).label}
                </span>
              </div>
            )}
            {repoStatus && (
              <>
                <div className="stat-item">
                  <span className="stat-label">Modified files</span>
                  <span className="stat-val" style={{ color: repoStatus.unstaged > 0 ? "var(--yellow)" : "var(--text)" }}>
                    {repoStatus.unstaged}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Staged changes</span>
                  <span className="stat-val" style={{ color: repoStatus.staged > 0 ? "var(--blue)" : "var(--text)" }}>
                    {repoStatus.staged}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Commits Ahead (Local Only)</span>
                  <span className="stat-val" style={{ color: repoStatus.ahead > 0 ? "var(--purple)" : "var(--text)" }}>
                    {repoStatus.ahead}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Health Card */}
        <div className="dashboard-card">
          <h3 className="card-title">Repository Health</h3>
          <div className="health-status">
            {repoStatus ? (
              repoStatus.clean && repoStatus.ahead === 0 ? (
                <div className="health-ok">
                  <div className="status-indicator success" />
                  <div>
                    <strong style={{ display: "block", marginBottom: 2 }}>In Sync</strong>
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Your repository is clean and perfectly matching the remote branch.</span>
                  </div>
                </div>
              ) : (
                <div className="health-warn">
                  <div className="status-indicator warning" />
                  <div>
                    <strong style={{ display: "block", marginBottom: 2 }}>Attention Needed</strong>
                    <span style={{ fontSize: 12, color: "var(--text-muted)" }}>
                      {repoStatus.ahead > 0 
                        ? `You have ${repoStatus.ahead} pending commits that need to be pushed.` 
                        : "You have uncommitted modifications in your workspace."}
                    </span>
                  </div>
                </div>
              )
            ) : (
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>Loading repository status…</span>
            )}
          </div>
        </div>

        {/* Connected Accounts Card */}
        <div className="dashboard-card">
          <h3 className="card-title">Connected Identity</h3>
          <div className="account-summary-card">
            {activeAccount ? (
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {activeAccount.avatar_url ? (
                  <img src={activeAccount.avatar_url} alt="" style={{ width: 40, height: 40, borderRadius: "50%" }} />
                ) : (
                  <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--primary-gradient)", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontWeight: 700 }}>
                    {activeAccount.username[0].toUpperCase()}
                  </div>
                )}
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{activeAccount.display_name || activeAccount.username}</div>
                  <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{activeAccount.provider} · {activeAccount.username}</div>
                </div>
              </div>
            ) : (
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>No accounts connected</span>
            )}
          </div>
        </div>

        {/* Deployment Status Card */}
        <div className="dashboard-card">
          <h3 className="card-title">Deployment Status</h3>
          <div className="deployment-status-card">
            <div className="deployment-status-row">
              <span className="stat-label">Pipeline Environment</span>
              <span className="stat-val">Production</span>
            </div>
            <div className="deployment-status-row">
              <span className="stat-label">Trigger Rule</span>
              <span className="stat-val" style={{ color: "var(--text-muted)", fontSize: "12px" }}>Manual Push Only</span>
            </div>
            <div className="deployment-status-row">
              <span className="stat-label">Last Run Status</span>
              <span className="stat-val" style={{ color: "var(--green)", display: "flex", alignItems: "center", gap: "5px", fontWeight: 700 }}>
                ● Active
              </span>
            </div>
          </div>
        </div>

        {/* Recent Repositories Card */}
        <div className="dashboard-card">
          <h3 className="card-title">Recent Repositories</h3>
          <div className="recent-repos-list">
            {recentRepos && recentRepos.filter(p => p !== repo).length > 0 ? (
              recentRepos.filter(p => p !== repo).slice(0, 3).map((p, idx) => (
                <div key={idx} className="recent-repo-item" onClick={() => onSelectRepo(p)}>
                  <span className="recent-repo-item-name">{getFolderName(p)}</span>
                  <span className="recent-repo-item-path" title={p}>{p}</span>
                </div>
              ))
            ) : (
              <span style={{ fontSize: 12, color: "var(--text-muted)" }}>No other recent repositories</span>
            )}
          </div>
        </div>

        {/* Activity Card */}
        <div className="dashboard-card" style={{ gridColumn: "1 / -1" }}>
          <h3 className="card-title">Recent Activity</h3>
          <div className="activity-list">
            {recentCommits.length === 0 ? (
              <p style={{ fontSize: 12, color: "var(--text-muted)" }}>No recent commits found.</p>
            ) : (
              recentCommits.map(c => (
                <div key={c.hash} className="activity-item" style={{ borderBottom: "1px solid var(--border)", paddingBottom: 8 }}>
                  <span className="activity-hash">{c.short_hash}</span>
                  <div className="activity-details">
                    <span className="activity-msg">{c.message}</span>
                    <span className="activity-meta">{c.author} · {c.date}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── App Shell ────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null); // Application User
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  const [activeTab, setActiveTab] = useState("dashboard");
  const [repo, setRepo] = useState("");
  const [recentRepos, setRecentRepos] = useState(() => ls.get("recent_repos", []));
  const [logs, setLogs] = useState([]);
  const [theme, setTheme] = useState(() => ls.get("theme", "dark"));
  const [branches, setBranches] = useState([]);
  const [currentBranch, setCurrentBranch] = useState("");
  const [activeAccount, setActiveAccount] = useState(null);

  // ─── Callbacks & Helpers ──────────────────────────────────────────────────
  const onLog = useCallback((entry) => setLogs(prev => [...prev, entry]), []);

  const loadActiveAccount = useCallback(async () => {
    try {
      const list = await invoke("get_accounts");
      if (list && list.length > 0) {
        setActiveAccount(list[0]);
        setNeedsOnboarding(false);
      } else {
        setActiveAccount(null);
        setNeedsOnboarding(true);
      }
    } catch (e) { console.error(e); }
  }, []);

  const loadBranches = useCallback(async (path) => {
    if (!path) return;
    try {
      const list = await invoke("list_branches", { path });
      setBranches(list);
      setCurrentBranch(list.find(b => b.current)?.name || "");
    } catch {}
  }, []);

  const addToRecent = useCallback((path) => {
    setRecentRepos(prev => {
      const updated = [path, ...prev.filter(p => p !== path)].slice(0, 15);
      ls.set("recent_repos", updated);
      return updated;
    });
  }, []);

  const toggleTheme = () => setTheme(t => t === "dark" ? "light" : "dark");

  // ─── Effects ──────────────────────────────────────────────────────────────
  // Startup Auth Validation
  useEffect(() => {
    (async () => {
      if (typeof window !== "undefined" && !window.__TAURI_INTERNALS__) {
        console.error("Tauri bridge not found. Run with 'npm run tauri dev'");
        setCheckingAuth(false);
        return;
      }

      try {
        const currentUser = await invoke("get_current_user");
        if (currentUser) {
          setUser(currentUser);
          await loadActiveAccount();
        } else {
          setUser(null);
        }
      } catch (e) {
        console.error("Startup auth check failed:", e);
      } finally {
        setCheckingAuth(false);
      }
    })();
  }, [loadActiveAccount]);

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme === "light" ? "light" : "");
    ls.set("theme", theme);
  }, [theme]);

  // Listen for backend git-log events
  useEffect(() => {
    const unlisten = listen("git-log", (e) => {
      const { step, output, success } = e.payload;
      setLogs(prev => [...prev, { step, output, success }]);
    });
    return () => { unlisten.then(fn => fn()); };
  }, []);

  // Load active account from DB
  useEffect(() => {
    if (user) {
      loadActiveAccount();
    }
  }, [user, loadActiveAccount]);

  // Background synchronization every 15 minutes
  useEffect(() => {
    if (!user) return;
    
    const runSync = async () => {
      try {
        const list = await invoke("get_accounts");
        for (const acc of list) {
          await invoke("sync_repositories", { accountId: acc.id });
        }
        onLog({ step: "Background Sync", output: "✓ Repositories synchronized in background", success: true });
        loadActiveAccount();
      } catch (e) {
        console.error("Background sync failed:", e);
      }
    };

    // Run initial sync shortly after startup
    const initialTimeout = setTimeout(runSync, 5000);

    // Run interval every 15 minutes
    const interval = setInterval(runSync, 15 * 60 * 1000);

    return () => {
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [user, onLog, loadActiveAccount]);

  const selectRepo = useCallback(async (path) => {
    try {
      await invoke("validate_git_repo", { path });
      setRepo(path);
      addToRecent(path);
      setLogs([]);
      setActiveTab("dashboard");
      await loadBranches(path);
      // Auto-pull if enabled
      if (ls.get("auto_pull", false)) {
        try { await invoke("pull_branch", { path }); onLog({ step: "Auto-pull", output: "✓ Pulled latest changes", success: true }); }
        catch (e) { onLog({ step: "Auto-pull", output: String(e), success: false }); }
      }
    } catch (e) {
      onLog({ step: "Validation", output: String(e), success: false });
    }
  }, [addToRecent, loadBranches, onLog]);

  const openFolder = async () => {
    const selected = await open({ directory: true, multiple: false });
    if (selected) await selectRepo(selected);
  };

  // Auto-load CWD on startup
  useEffect(() => {
    (async () => {
      try { const dir = await invoke("get_project_dir"); if (dir) await selectRepo(dir); } catch {}
    })();
  }, []); // eslint-disable-line

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const map = { p:"deploy", b:"branches", k:"console", t:"tags", ",":"settings" };
      const tab = map[e.key.toLowerCase()];
      if (tab) { e.preventDefault(); setActiveTab(tab); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const switchBranch = async (name) => {
    if (!repo || name === currentBranch) return;
    try {
      await invoke("switch_branch", { path: repo, name });
      await loadBranches(repo);
      onLog({ step: "Branch", output: `✓ Switched to: ${name}`, success: true });
    } catch (e) { onLog({ step: "Branch", output: String(e), success: false }); }
  };

  const handleSignOut = useCallback(async () => {
    try {
      await invoke("logout_user");
      ls.set("auth_user", null);
      ls.set("recent_repos", []);
      setUser(null);
      setActiveAccount(null);
      setRepo("");
      setRecentRepos([]);
      setNeedsOnboarding(false);
    } catch (e) {
      console.error("Sign out failed:", e);
    }
  }, []);

  const folderName = getFolderName(repo);

  const NAV = [
    { id:"dashboard",    label:"Dashboard",    icon:I.dashboard,section:null },
    { id:"deploy",       label:"Deploy",       icon:I.deploy,  section:null },
    { id:"history",      label:"History",      icon:I.history, section:null },
    { id:"branches",     label:"Branches",     icon:I.branch,  section:null },
    { id:"stash",        label:"Stash",        icon:I.layers,  section:null },
    { id:"tags",         label:"Tags",         icon:I.tag,     section:null },
    { id:"repos",        label:"Repos",        icon:I.repos,   section:"divider" },
    { id:"hooks",        label:"Hooks",        icon:I.hook,    section:null },
    { id:"submodules",   label:"Submodules",   icon:I.box,     section:null },
    { id:"integrations", label:"Integrations", icon:I.link,    section:null },
    { id:"console",      label:"Console",      icon:I.console, section:"divider" },
    { id:"settings",     label:"Settings",     icon:I.settings,section:null },
    { id:"about",        label:"About",        icon:I.info,    section:null },
    { id:"contact",      label:"Contact",      icon:I.mail,    section:null },
  ];

  if (checkingAuth) {
    return (
      <div className="login-screen" style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100vh" }}>
        <div className="login-glow-left" />
        <div className="login-glow-right" />
        <div style={{ textAlign: "center" }}>
          <div className="spinner" style={{ width: 40, height: 40, border: "3px solid rgba(168, 85, 247, 0.2)", borderTopColor: "var(--primary)" }} />
          <p style={{ marginTop: 15, fontSize: 13, color: "var(--text-muted)", letterSpacing: "0.05em" }}>VERIFYING SESSION...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthSuccess={(usr) => { setUser(usr); loadActiveAccount(); }} />;
  }

  if (needsOnboarding) {
    return <OnboardingView onLogin={() => loadActiveAccount()} />;
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-mark">{I.logo}</div>
          <div className="logo-text">
            <span className="logo-name">Git Push Studio</span>
            <span className="logo-by">by Trendloom</span>
          </div>
        </div>

        <div className="sidebar-repo-section">
          <div className="sidebar-repo" onClick={openFolder} title="Open repository">
            <div className="sidebar-repo-icon">{I.folder}</div>
            <div className="sidebar-repo-info">
              <span className="sidebar-repo-name">{folderName || "Open Repository…"}</span>
              {repo && <span className="sidebar-repo-path">{repo}</span>}
            </div>
          </div>
          {repo && branches.length > 0 && (
            <div className="sidebar-branch-select">
              <select value={currentBranch} onChange={e => switchBranch(e.target.value)}>
                {branches.filter(b=>!b.remote).map(b => (
                  <option key={b.name} value={b.name}>{b.name}</option>
                ))}
              </select>
            </div>
          )}
          {activeAccount && (
            <div className="sidebar-account-pill">
              {I.user}<span>{activeAccount.username} ({activeAccount.provider})</span>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {NAV.map((tab, idx) => (
            <div key={tab.id}>
              {tab.section === "divider" && <div style={{height:1,background:"var(--border)",margin:"4px 0"}}/>}
              <button
                className={`nav-item ${activeTab===tab.id?"active":""}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.id==="console" && logs.length>0 && <span className="nav-badge">{logs.length}</span>}
              </button>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme==="dark"?I.sun:I.moon}
            <span>{theme==="dark"?"Light Mode":"Dark Mode"}</span>
          </button>
          <button className="btn-signout" onClick={handleSignOut}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            <span>Sign Out</span>
          </button>
          <div className="kbd-hint">⌘P Deploy · ⌘B Branches · ⌘K Console</div>
        </div>
      </aside>

      <main className="main">
        {activeTab==="dashboard"    && <DashboardView repo={repo} recentRepos={recentRepos} onSelectRepo={selectRepo} activeAccount={activeAccount} logs={logs} onLog={onLog} />}
        {activeTab==="deploy"       && <DeployView repo={repo} activeAccount={activeAccount} logs={logs} onLog={onLog} />}
        {activeTab==="history"      && <HistoryView repo={repo} onLog={onLog} />}
        {activeTab==="branches"     && <BranchesView repo={repo} onLog={onLog} />}
        {activeTab==="stash"        && <StashView repo={repo} onLog={onLog} />}
        {activeTab==="tags"         && <TagsView repo={repo} onLog={onLog} />}
        {activeTab==="repos"        && <ReposView repo={repo} recentRepos={recentRepos} onSelectRepo={selectRepo} onLog={onLog} />}
        {activeTab==="hooks"        && <HooksView repo={repo} onLog={onLog} />}
        {activeTab==="submodules"   && <SubmodulesView repo={repo} onLog={onLog} />}
        {activeTab==="integrations" && <IntegrationsView repo={repo} onLog={onLog} />}
        {activeTab==="console"      && <ConsoleView repo={repo} logs={logs} onClear={()=>setLogs([])} />}
        {activeTab==="settings"     && <SettingsView theme={theme} onThemeToggle={toggleTheme} onAccountsChange={loadActiveAccount} />}
        {activeTab==="about"        && <AboutView />}
        {activeTab==="contact"      && <ContactView />}
      </main>
    </div>
  );
}
