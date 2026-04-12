import React, { useState, useRef, useEffect, useCallback } from 'react';
import './DashboardPage.css';
import {
  apiUpload, apiGetDatasets, apiDeleteDataset,
  apiQuery, apiGetHistory, apiLogout
} from '../api';

const Icon = {
  Upload: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>
    </svg>
  ),
  File: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>
    </svg>
  ),
  Csv: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>
    </svg>
  ),
  Image: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>
    </svg>
  ),
  Pdf: () => (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/>
    </svg>
  ),
  Trash: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4h6v2"/>
    </svg>
  ),
  Send: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
      <path d="M22 2L11 13M22 2L15 22l-4-9-9-4 20-7z"/>
    </svg>
  ),
  Chart: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>
    </svg>
  ),
  Sparkle: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z"/>
    </svg>
  ),
  Logout: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
    </svg>
  ),
  History: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  Refresh: () => (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/>
    </svg>
  ),
  Cache: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>
    </svg>
  ),
};

const ACCEPT = '.pdf,.csv,.xlsx,.xls,.png,.jpg,.jpeg,.webp,.txt,.docx,.json';

const SUGGESTIONS = [
  'Give me a summary of this dataset',
  'What are the key trends?',
  'Compare the top performing segments',
  'Identify any anomalies or outliers',
  'Break down the figures by category',
];

function fileIcon(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  if (['png','jpg','jpeg','webp'].includes(ext)) return <Icon.Image />;
  if (ext === 'csv') return <Icon.Csv />;
  if (ext === 'pdf') return <Icon.Pdf />;
  return <Icon.File />;
}

function fileColor(name) {
  const ext = (name || '').split('.').pop().toLowerCase();
  if (['png','jpg','jpeg','webp'].includes(ext)) return 'var(--c-violet)';
  if (ext === 'csv') return 'var(--c-emerald)';
  if (ext === 'pdf') return 'var(--c-rose)';
  return 'var(--c-indigo)';
}

function formatSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// Remove follow-up block from displayed text
function stripFollowUp(text) {
  if (!text) return text;
  return text
    .replace(/\n*💡 \*\*You might also ask:\*\*[\s\S]*$/, '')
    .replace(/\n*\*\*You might also ask:\*\*[\s\S]*$/, '')
    .replace(/\n*You might also ask:[\s\S]*$/, '')
    .trim();
}

function extractFollowUps(text) {
  if (!text) return [];

  const match1 = text.match(/💡 \*\*You might also ask:\*\*\n([\s\S]*?)$/);
  if (match1) return match1[1].split('\n').map(l => l.replace(/^[-*]\s*/, '').trim()).filter(Boolean).slice(0, 3);

  const match2 = text.match(/\*\*You might also ask:\*\*\n([\s\S]*?)$/);
  if (match2) return match2[1].split('\n').map(l => l.replace(/^[-*]\s*/, '').trim()).filter(Boolean).slice(0, 3);

  const match3 = text.match(/You might also ask:\n([\s\S]*?)$/);
  if (match3) return match3[1].split('\n').map(l => l.replace(/^[-*]\s*/, '').trim()).filter(Boolean).slice(0, 3);

  return [];
}
// Render bold markdown and newlines
function formatMsg(text) {
  if (!text) return null;
  const clean = stripFollowUp(text);
  return clean.split('\n').map((line, i, arr) => {
    const parts = line.split(/\*\*(.*?)\*\*/g);
    return (
      <p key={i} style={{ marginBottom: i < arr.length - 1 ? '0.35rem' : 0 }}>
        {parts.map((p, j) => j % 2 === 1 ? <strong key={j}>{p}</strong> : p)}
      </p>
    );
  });
}

// Mini bar chart from backend chart_data
function MiniChart({ chartData }) {
  if (!chartData || !chartData.labels || !chartData.datasets) return null;
  const dataset = chartData.datasets[0];
  const values  = dataset?.data || [];
  const labels  = chartData.labels || [];
  const max     = Math.max(...values, 1);

  return (
    <div className="mini-chart">
      <div className="mini-chart__label">{chartData.title || dataset?.label || 'Chart'}</div>
      <div className="mini-chart__bars">
        {values.map((v, i) => (
          <div key={i} className="mini-chart__bar-wrap" title={`${labels[i]}: ${v}`}>
            <div
              className="mini-chart__bar"
              style={{ '--h': `${(v / max) * 100}%`, animationDelay: `${i * 0.04}s` }}
            />
          </div>
        ))}
      </div>
      {labels.length > 0 && (
        <div style={{ display: 'flex', gap: '4px', marginTop: '4px', flexWrap: 'wrap' }}>
          {labels.slice(0, 6).map((l, i) => (
            <span key={i} style={{ fontSize: '0.58rem', color: 'var(--c-text-soft)', flex: '1', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{l}</span>
          ))}
        </div>
      )}
    </div>
  );
}

// Toast notification
function Toast({ msg, onClose }) {
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(onClose, 5000);
    return () => clearTimeout(t);
  }, [msg, onClose]);
  if (!msg) return null;
  return (
    <div style={{
      position:'fixed', bottom:'1.5rem', right:'1.5rem', zIndex:999,
      background:'#fff', border:'1.5px solid rgba(228,31,94,0.25)',
      borderRadius:'12px', padding:'0.75rem 1.1rem',
      boxShadow:'0 8px 28px rgba(0,0,0,0.1)',
      display:'flex', alignItems:'center', gap:'0.6rem',
      fontSize:'0.82rem', color:'var(--c-rose)', maxWidth:'360px',
      animation:'fadeUp 0.25s ease both',
    }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
      </svg>
      {msg}
      <button onClick={onClose} style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'var(--c-text-soft)', padding:'2px', fontSize:'0.85rem' }}>✕</button>
    </div>
  );
}

export default function DashboardPage({ onLogout }) {
  const [datasets, setDatasets]               = useState([]);
  const [activeDataset, setActiveDataset]     = useState(null);
  const [datasetsLoading, setDatasetsLoading] = useState(false);
  const [uploadLoading, setUploadLoading]     = useState(false);
  const [messages, setMessages]               = useState([
    { role: 'ai', content: 'Welcome! Upload a file on the left, then ask me anything — powered by Gemini AI ✦', chartData: null, cached: false },
  ]);
  const [input, setInput]                     = useState('');
  const [queryLoading, setQueryLoading]       = useState(false);
  const [dragging, setDragging]               = useState(false);
  const [toast, setToast]                     = useState('');
  const [historyLoading, setHistoryLoading]   = useState(false);
  const [showHistory, setShowHistory]         = useState(false);

  const fileInputRef = useRef(null);
  const bottomRef    = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, queryLoading]);

  const loadDatasets = useCallback(async () => {
    setDatasetsLoading(true);
    const { data, error } = await apiGetDatasets();
    setDatasetsLoading(false);
    if (error) { setToast(error); return; }
    const list = data?.datasets || [];
    setDatasets(list);
    if (!activeDataset && list.length > 0) setActiveDataset(list[0]);
  }, []); // eslint-disable-line

  useEffect(() => { loadDatasets(); }, []); // eslint-disable-line

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList);
    if (!files.length) return;

    for (const file of files) {
      setUploadLoading(true);
      const { data, error } = await apiUpload(file);
      setUploadLoading(false);

      if (error) { setToast(`Upload failed: ${error}`); continue; }

      const newDs       = data?.dataset;
      const autoSummary = data?.auto_summary || '';

      if (newDs) {
        setDatasets(prev => {
          const exists = prev.find(d => d.id === newDs.id);
          return exists ? prev : [newDs, ...prev];
        });
        setActiveDataset(newDs);
      }

      setMessages(prev => [...prev, {
        role: 'ai',
        content: `✅ **${file.name}** uploaded successfully!\n\n${autoSummary || 'Ask me anything about this dataset.'}`,
        chartData: null,
        cached: false,
      }]);
    }
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleDelete = async (ds, e) => {
    e.stopPropagation();
    const { error } = await apiDeleteDataset(ds.id);
    if (error) { setToast(`Delete failed: ${error}`); return; }
    setDatasets(prev => prev.filter(d => d.id !== ds.id));
    if (activeDataset?.id === ds.id) {
      setActiveDataset(null);
      setMessages([{ role: 'ai', content: 'Dataset deleted. Upload a new file to continue.', chartData: null, cached: false }]);
    }
  };

  const selectDataset = (ds) => {
    setActiveDataset(ds);
    setShowHistory(false);
    setMessages([{
      role: 'ai',
      content: `📂 Selected **${ds.filename}** (${ds.row_count || '?'} rows · ${ds.column_count || '?'} columns). Ask me anything!`,
      chartData: null,
      cached: false,
    }]);
  };

  const loadHistory = async () => {
    if (!activeDataset) return;
    setHistoryLoading(true);
    setShowHistory(true);
    const { data, error } = await apiGetHistory(activeDataset.id);
    setHistoryLoading(false);
    if (error) { setToast(error); return; }

    const history = data?.history || [];
    if (history.length === 0) {
      setMessages([{ role: 'ai', content: 'No previous queries for this dataset yet.', chartData: null, cached: false }]);
      return;
    }
    const msgs = [{ role: 'ai', content: `📜 Showing history for **${activeDataset.filename}**:`, chartData: null, cached: false }];
    history.forEach(h => {
      msgs.push({ role: 'user', content: h.question, chartData: null, cached: false });
      msgs.push({
        role: 'ai',
        content: h.answer,
        chartData: h.chart_data ? (typeof h.chart_data === 'string' ? JSON.parse(h.chart_data) : h.chart_data) : null,
        cached: false,
      });
    });
    setMessages(msgs);
  };

  const sendMessage = async (text) => {
    const q = (text || input).trim();
    if (!q || queryLoading) return;

    if (!activeDataset) {
      setToast('Please upload and select a dataset first.');
      return;
    }

    setInput('');
    setShowHistory(false);
    setMessages(prev => [...prev, { role: 'user', content: q, chartData: null, cached: false }]);
    setQueryLoading(true);

    const { data, error } = await apiQuery(q, activeDataset.id);
    setQueryLoading(false);

    if (error) {
      setMessages(prev => [...prev, { role: 'ai', content: `❌ ${error}`, chartData: null, cached: false }]);
      return;
    }

    setMessages(prev => [...prev, {
      role: 'ai',
      content: data?.answer || 'No response received.',
      chartData: data?.chart_data || null,
      cached: data?.cached || false,
    }]);
  };

  const handleLogout = () => {
    apiLogout();
    if (onLogout) onLogout();
  };

  return (
    <div className="dash">
      <Toast msg={toast} onClose={() => setToast('')} />

      {/* SIDEBAR */}
      <aside className="dash__sidebar">
        <div className="sidebar__section">
          <div className="sidebar__heading">
            <Icon.Upload /> Data Sources
            <button title="Refresh" onClick={loadDatasets}
              style={{ marginLeft:'auto', background:'none', border:'none', cursor:'pointer', color:'var(--c-indigo)', display:'flex', padding:'2px' }}>
              <Icon.Refresh />
            </button>
          </div>

          <div
            className={`drop-zone ${dragging ? 'drop-zone--active' : ''}`}
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            onClick={() => !uploadLoading && fileInputRef.current.click()}
          >
            <input ref={fileInputRef} type="file" multiple accept={ACCEPT}
              style={{ display:'none' }} onChange={e => handleFiles(e.target.files)} />
            <div className="drop-zone__icon">
              {uploadLoading
                ? <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation:'spin 0.8s linear infinite' }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                : <Icon.Upload />
              }
            </div>
            <p className="drop-zone__main">{uploadLoading ? 'Uploading…' : 'Drop files here'}</p>
            <p className="drop-zone__sub">PDF · CSV · Excel · Word · JSON</p>
            {!uploadLoading && (
              <button className="drop-zone__btn" onClick={e => { e.stopPropagation(); fileInputRef.current.click(); }}>
                Browse files
              </button>
            )}
          </div>

          {datasetsLoading && (
            <p style={{ fontSize:'0.75rem', color:'var(--c-text-soft)', textAlign:'center', padding:'0.5rem' }}>Loading…</p>
          )}

          {datasets.length > 0 && (
            <div className="file-list">
              {datasets.map(ds => (
                <div key={ds.id} className="file-item"
                  style={{
                    '--fc': fileColor(ds.filename),
                    cursor:'pointer',
                    outline: activeDataset?.id === ds.id ? '2px solid var(--c-indigo)' : 'none',
                    outlineOffset:'1px', borderRadius:'10px',
                  }}
                  onClick={() => selectDataset(ds)}
                >
                  <span className="file-item__icon">{fileIcon(ds.filename)}</span>
                  <div className="file-item__info">
                    <span className="file-item__name">{ds.filename}</span>
                    <span className="file-item__size">
                      {ds.row_count ? `${ds.row_count} rows` : formatSize(ds.size)}
                    </span>
                  </div>
                  <button className="file-item__del" onClick={e => handleDelete(ds, e)} title="Delete">
                    <Icon.Trash />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="sidebar__section">
          <div className="sidebar__heading"><Icon.Sparkle /> Suggested queries</div>
          <div className="suggestions">
            {SUGGESTIONS.map(s => (
              <button key={s} className="suggestion" onClick={() => sendMessage(s)}>{s}</button>
            ))}
          </div>
        </div>

        <button onClick={handleLogout}
          style={{
            marginTop:'auto', display:'flex', alignItems:'center', gap:'0.5rem',
            background:'none', border:'1.5px solid var(--c-border)', borderRadius:'10px',
            padding:'0.55rem 0.9rem', cursor:'pointer', color:'var(--c-text-mid)',
            fontSize:'0.8rem', fontFamily:'var(--font-body)', transition:'all 0.2s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor='var(--c-rose)'; e.currentTarget.style.color='var(--c-rose)'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor='var(--c-border)'; e.currentTarget.style.color='var(--c-text-mid)'; }}
        >
          <Icon.Logout /> Sign out
        </button>
      </aside>

      {/* CHAT AREA */}
      <main className="dash__chat">
        <div className="chat-header">
          <div className="chat-header__title">
            <Icon.Chart />
            {activeDataset ? activeDataset.filename : 'Intelligence Layer'}
          </div>
          <div className="chat-header__meta" style={{ display:'flex', alignItems:'center', gap:'0.75rem' }}>
            {activeDataset
              ? <><span className="chat-header__dot chat-header__dot--on" />Gemini AI · Ready</>
              : <><span className="chat-header__dot" />No dataset selected</>
            }
            {activeDataset && (
              <button onClick={loadHistory}
                style={{
                  background: showHistory ? 'rgba(124,58,237,0.08)' : 'none',
                  border:'1.5px solid var(--c-border)', borderRadius:'8px',
                  padding:'0.3rem 0.6rem', cursor:'pointer', color:'var(--c-indigo)',
                  display:'flex', alignItems:'center', gap:'0.3rem',
                  fontSize:'0.73rem', fontFamily:'var(--font-body)',
                }}>
                {historyLoading
                  ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ animation:'spin 0.8s linear infinite' }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
                  : <Icon.History />
                }
                History
              </button>
            )}
          </div>
        </div>

        <div className="chat-messages">
          {messages.map((msg, mi) => (
            <div key={mi} className={`msg msg--${msg.role}`}>
              {msg.role === 'ai' && <div className="msg__avatar"><Icon.Sparkle /></div>}
              <div className="msg__content">
                <div className={`msg__bubble msg__bubble--${msg.role}`}>

                  {/* Message text */}
                  {formatMsg(msg.content)}

                  {/* Follow-up clickable questions */}
                  {msg.role === 'ai' && extractFollowUps(msg.content).length > 0 && (
                    <div style={{
                      marginTop: '0.75rem',
                      borderTop: '1px solid rgba(124,58,237,0.1)',
                      paddingTop: '0.6rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem',
                    }}>
                      <span style={{ fontSize: '0.7rem', color: 'var(--c-text-soft)', marginBottom: '0.2rem' }}>
  You might also ask:
</span>
                      {extractFollowUps(msg.content).map((q, i) => (
                        <button
                          key={i}
                          onClick={() => sendMessage(q)}
                          style={{
                            background: 'rgba(124,58,237,0.06)',
                            border: '1px solid rgba(124,58,237,0.2)',
                            borderRadius: '8px',
                            padding: '0.4rem 0.7rem',
                            cursor: 'pointer',
                            color: 'var(--c-indigo)',
                            fontSize: '0.75rem',
                            fontFamily: 'var(--font-body)',
                            textAlign: 'left',
                            transition: 'all 0.2s',
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = 'rgba(124,58,237,0.12)';
                            e.currentTarget.style.borderColor = 'var(--c-indigo)';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = 'rgba(124,58,237,0.06)';
                            e.currentTarget.style.borderColor = 'rgba(124,58,237,0.2)';
                          }}
                        >
                          {q}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Cached badge */}
                  {msg.cached && msg.role === 'ai' && (
                    <div style={{ display:'flex', alignItems:'center', gap:'0.3rem', marginTop:'0.5rem', fontSize:'0.68rem', color:'var(--c-text-soft)' }}>
                      <Icon.Cache /> cached response
                    </div>
                  )}
                </div>

                {/* Chart below message */}
                {msg.chartData && <MiniChart chartData={msg.chartData} />}
              </div>
            </div>
          ))}

          {queryLoading && (
            <div className="msg msg--ai">
              <div className="msg__avatar"><Icon.Sparkle /></div>
              <div className="msg__content">
                <div className="msg__bubble msg__bubble--ai">
                  <div className="typing"><span /><span /><span /></div>
                </div>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="chat-input-area">
          <div className="chat-input-wrap">
            <input className="chat-input"
              placeholder={
                !activeDataset ? 'Upload & select a dataset first…'
                : queryLoading  ? 'Gemini is thinking…'
                : `Ask anything about ${activeDataset.filename}…`
              }
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
              disabled={queryLoading || !activeDataset}
            />
            <button className="chat-send"
              onClick={() => sendMessage()}
              disabled={queryLoading || !input.trim() || !activeDataset}>
              <Icon.Send />
            </button>
          </div>
          <p className="chat-disclaimer">Answers are generated by Gemini AI from your data. Always verify critical decisions independently.</p>
        </div>
      </main>

      {/* RIGHT PANEL */}
      <aside className="dash__meta">
        <div className="meta-card">
          <div className="meta-card__title">Active Dataset</div>
          {activeDataset ? (
            <>
              <p className="meta-card__desc" style={{ fontWeight:500, color:'var(--c-indigo)', marginBottom:'0.4rem' }}>{activeDataset.filename}</p>
              {activeDataset.row_count   && <p className="meta-card__desc">📊 {activeDataset.row_count} rows · {activeDataset.column_count} columns</p>}
              {activeDataset.uploaded_at && <p className="meta-card__desc" style={{ marginTop:'0.3rem', fontSize:'0.7rem' }}>Uploaded {new Date(activeDataset.uploaded_at).toLocaleDateString()}</p>}
            </>
          ) : (
            <p className="meta-card__empty">No dataset selected.</p>
          )}
        </div>

        <div className="meta-card">
          <div className="meta-card__title">All Datasets</div>
          {datasets.length === 0
            ? <p className="meta-card__empty">No files uploaded yet.</p>
            : datasets.map(ds => (
              <div key={ds.id} className="source-item" style={{ cursor:'pointer' }} onClick={() => selectDataset(ds)}>
                <span className="source-item__dot" style={{ background: fileColor(ds.filename) }} />
                <span className="source-item__name">{ds.filename}</span>
              </div>
            ))
          }
        </div>

        <div className="meta-card">
          <div className="meta-card__title">AI Engine</div>
          <p className="meta-card__desc">✦ Gemini 2.5 Flash</p>
          <p className="meta-card__desc" style={{ marginTop:'0.4rem', fontSize:'0.72rem' }}>
            Backend: <code style={{ fontSize:'0.68rem', color:'var(--c-indigo)' }}>localhost:5000</code>
          </p>
          <p className="meta-card__desc" style={{ marginTop:'0.3rem', fontSize:'0.72rem', color:'var(--c-emerald)' }}>
            ✓ CORS enabled · ✓ JWT auth · ✓ Cache
          </p>
        </div>

        <div className="meta-card meta-card--safe">
          <div className="meta-card__title">Privacy</div>
          <p className="meta-card__desc">All data is processed via your own Flask backend. Files are stored on your server.</p>
          <div className="privacy-badge">🔒 Your backend</div>
        </div>
      </aside>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}