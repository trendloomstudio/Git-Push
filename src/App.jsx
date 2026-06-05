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
function DeployView({ repo, logs, onLog }) {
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
  const [templates, setTemplates] = useState(() => ls.get("commit_templates", []));
  const [pendingCommits, setPendingCommits] = useState([]);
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
      // git add .
      onLog({ step: "git add .", output: "Staging all changes…", success: true });
      // We call git_push but it will stop at commit — but better to have dedicated commands
      // Use undo trick: invoke git add + git commit separately via shell plugin isn't available
      // Use git_push with a special flag — instead just call git_push and intercept
      // Actually: invoke git_push runs add+commit+push atomically. We need separate calls.
      // Since we don't have separate add/commit commands, we'll add them to Rust.
      // For now: use git_push but only up to commit by handling the results array.
      // The cleanest path: add stage_and_commit command. Let's call the existing git_push
      // but rename the UX so commit = stage+commit only, push = explicit push.
      // We'll invoke a new "stage_and_commit" command added to Rust.
      const result = await invoke("stage_and_commit", { path: repo, message });
      onLog({ step: "git add .", output: result.add_output, success: result.add_success });
      onLog({ step: "git commit", output: result.commit_output, success: result.commit_success });
      if (result.commit_success || result.nothing_to_commit) {
        setCommitStatus("done");
        setPushStatus("idle");
        await refreshStatus();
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
    const updated = [...templates, message.trim()].slice(-10);
    setTemplates(updated); ls.set("commit_templates", updated);
  };

  const isProtectedBranch = PROTECTED_BRANCHES.includes((repoStatus?.branch || "").toLowerCase());
  const canCommit = repo && message.trim() && commitStatus !== "processing" && pushStatus !== "processing";
  const canPush = repo && isVerified && commitStatus !== "processing" && pushStatus !== "processing";

  return (
    <div className="view-layout">
      <section className="panel">
        <div className="panel-header-row">
          <div className="panel-header"><h2>Deploy</h2><p>Commit and push to remote</p></div>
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
            <select value="" onChange={e => { if (e.target.value) setMessage(e.target.value); }} style={{ flex: 1 }}>
              <option value="">Load template…</option>
              {templates.map((t, i) => <option key={i} value={t}>{t.slice(0, 50)}</option>)}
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
            >
              {commitStatus === "processing" && <><span className="spinner" /> Committing…</>}
              {commitStatus === "idle" && "Create Commit"}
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
            >
              {pushStatus === "processing" && <><span className="spinner" /> Pushing…</>}
              {pushStatus === "idle" && (isProtectedBranch ? `⚠ Push Repository (${repoStatus?.branch})` : "Push Repository")}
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
        const tok = localStorage.getItem(`git_token_${p}`) || null;
        const results = await invoke("git_push", { path: p, message: msg, token: tok });
        setBatchStatus(s=>({...s,[p]: results.every(r=>r.success) ? "ok" : "fail"}));
      } catch { setBatchStatus(s=>({...s,[p]:"fail"})); }
    }
  };

  const sorted = [...recentRepos].sort((a,b) => {
    const ap = pinned.includes(a), bp = pinned.includes(b);
    return ap===bp ? 0 : ap ? -1 : 1;
  });

  return (
    <div className="repos-view">
      <div className="view-header-row">
        <div className="repos-header"><h2>Repositories</h2><p>{recentRepos.length} recent</p></div>
      </div>
      {selected.length>0 && (
        <div className="batch-actions">
          <span>{selected.length} selected</span>
          <input value={batchMsg} onChange={e=>setBatchMsg(e.target.value)} placeholder="Commit message…" style={{flex:1,padding:"4px 8px",fontSize:12}} />
          <button className="btn-sm active" onClick={pushAll}>{I.upload} Push All</button>
          <button className="btn-sm" onClick={()=>setSelected([])}>Clear</button>
        </div>
      )}
      {sorted.length===0 && <div className="empty-state">No recent repositories.</div>}
      <div className="repo-list">
        {sorted.map(path=>{
          const isActive = path===repo;
          const isPinned = pinned.includes(path);
          const bst = batchStatus[path];
          return (
            <div key={path} className={`repo-card ${isActive?"active":""}`} onClick={()=>onSelectRepo(path)}>
              <input type="checkbox" className="repo-card-check" checked={selected.includes(path)} onClick={e=>e.stopPropagation()} onChange={()=>toggleSelect(path)} />
              <div className="repo-card-left">
                <span className="repo-icon">{I.repos}</span>
                <div className="repo-card-info">
                  <span className="repo-card-name">{getFolderName(path)}</span>
                  <span className="repo-card-path">{path}</span>
                </div>
              </div>
              <div className="repo-card-right">
                {bst && <span className={`chip ${bst==="ok"?"chip-ok":bst==="running"?"chip-info":"chip-red"}`}>{bst}</span>}
                {isActive && <span className="chip chip-active">active</span>}
                <button className={`star-btn ${isPinned?"active":""}`} onClick={e=>{e.stopPropagation();togglePin(path);}} title={isPinned?"Unpin":"Pin"}>
                  {isPinned?I.star:I.starO}
                </button>
              </div>
            </div>
          );
        })}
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
function SettingsView({ theme, onThemeToggle }) {
  const [autoPull, setAutoPull] = useState(() => ls.get("auto_pull", false));
  const [accounts, setAccounts] = useState(() => ls.get("git_accounts", []));
  const [showAdd, setShowAdd] = useState(false);
  const [newAcc, setNewAcc] = useState({ provider: "github", username: "", token: "" });

  const saveAutoPull = (v) => { setAutoPull(v); ls.set("auto_pull", v); };

  const addAccount = () => {
    if (!newAcc.username.trim()) return;
    const updated = [...accounts, newAcc];
    setAccounts(updated); ls.set("git_accounts", updated);
    setNewAcc({ provider:"github", username:"", token:"" }); setShowAdd(false);
  };

  const removeAccount = (i) => {
    const updated = accounts.filter((_,idx)=>idx!==i);
    setAccounts(updated); ls.set("git_accounts", updated);
  };

  const exportSettings = async () => {
    const keys = ["commit_templates","pinned_repos","auto_pull","git_accounts","slack_webhook","discord_webhook","gh_ci_token"];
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
            Git Accounts
            <button className="btn-sm" style={{marginLeft:"auto"}} onClick={()=>setShowAdd(!showAdd)}>{I.plus} Add</button>
          </div>
          {showAdd && (
            <div className="add-account-form">
              <select value={newAcc.provider} onChange={e=>setNewAcc({...newAcc,provider:e.target.value})}>
                <option value="github">GitHub</option>
                <option value="gitlab">GitLab</option>
                <option value="bitbucket">Bitbucket</option>
              </select>
              <input value={newAcc.username} onChange={e=>setNewAcc({...newAcc,username:e.target.value})} placeholder="Username" />
              <input type="password" value={newAcc.token} onChange={e=>setNewAcc({...newAcc,token:e.target.value})} placeholder="Personal Access Token" />
              <button className="btn-primary" onClick={addAccount}>Save Account</button>
            </div>
          )}
          <div className="account-list-settings">
            {accounts.length===0 && <div style={{fontSize:12,color:"var(--text-muted)"}}>No accounts configured.</div>}
            {accounts.map((a,i)=>(
              <div key={i} className="account-settings-item">
                <div className="account-settings-info">
                  <span className="account-settings-name">{a.username}</span>
                  <span className="account-settings-sub">{a.provider}</span>
                </div>
                <button className="btn-icon danger" onClick={()=>removeAccount(i)}>{I.trash}</button>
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

// ─── DashboardView ────────────────────────────────────────────────────────
function DashboardView({ repo, recentRepos, onSelectRepo, logs, onLog }) {
  const [recentCommits, setRecentCommits] = useState([]);
  const [branch, setBranch] = useState("");
  const [repoStatus, setRepoStatus] = useState(null);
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
  const [activeTab, setActiveTab] = useState("dashboard");
  const [repo, setRepo] = useState("");
  const [recentRepos, setRecentRepos] = useState(() => ls.get("recent_repos", []));
  const [logs, setLogs] = useState([]);
  const [theme, setTheme] = useState(() => ls.get("theme", "dark"));
  const [branches, setBranches] = useState([]);
  const [currentBranch, setCurrentBranch] = useState("");
  const activeAccount = ls.get("git_accounts", [])[0] || null;

  // Apply theme
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme === "light" ? "light" : "");
    ls.set("theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === "dark" ? "light" : "dark");

  const onLog = useCallback((entry) => setLogs(prev => [...prev, entry]), []);

  // Listen for backend git-log events
  useEffect(() => {
    const unlisten = listen("git-log", (e) => {
      const { step, output, success } = e.payload;
      setLogs(prev => [...prev, { step, output, success }]);
    });
    return () => { unlisten.then(fn => fn()); };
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
          <div className="kbd-hint">⌘P Deploy · ⌘B Branches · ⌘K Console</div>
        </div>
      </aside>

      <main className="main">
        {activeTab==="dashboard"    && <DashboardView repo={repo} recentRepos={recentRepos} onSelectRepo={selectRepo} logs={logs} onLog={onLog} />}
        {activeTab==="deploy"       && <DeployView repo={repo} logs={logs} onLog={onLog} />}
        {activeTab==="history"      && <HistoryView repo={repo} onLog={onLog} />}
        {activeTab==="branches"     && <BranchesView repo={repo} onLog={onLog} />}
        {activeTab==="stash"        && <StashView repo={repo} onLog={onLog} />}
        {activeTab==="tags"         && <TagsView repo={repo} onLog={onLog} />}
        {activeTab==="repos"        && <ReposView repo={repo} recentRepos={recentRepos} onSelectRepo={selectRepo} onLog={onLog} />}
        {activeTab==="hooks"        && <HooksView repo={repo} onLog={onLog} />}
        {activeTab==="submodules"   && <SubmodulesView repo={repo} onLog={onLog} />}
        {activeTab==="integrations" && <IntegrationsView repo={repo} onLog={onLog} />}
        {activeTab==="console"      && <ConsoleView repo={repo} logs={logs} onClear={()=>setLogs([])} />}
        {activeTab==="settings"     && <SettingsView theme={theme} onThemeToggle={toggleTheme} />}
        {activeTab==="about"        && <AboutView />}
        {activeTab==="contact"      && <ContactView />}
      </main>
    </div>
  );
}
