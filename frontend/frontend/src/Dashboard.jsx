// ── Chart renderer ───────────────────────────────
function ChartWidget({ chartData }) {
  const canvasRef = React.useRef(null);
  const chartRef  = React.useRef(null);

  React.useEffect(() => {
    if (!canvasRef.current || !chartData) return;
    if (chartRef.current) chartRef.current.destroy();
    chartRef.current = new Chart(canvasRef.current, chartData);
    return () => { if (chartRef.current) chartRef.current.destroy(); };
  }, [chartData]);

  return (
    <div className="message-chart">
      <canvas ref={canvasRef}></canvas>
    </div>
  );
}

// ── Strip follow-up block from answer text ────────
// So only the buttons show it — not raw text
function stripFollowUpBlock(text) {
  if (!text) return "";
  return text.replace(/\n\n💡 \*\*You might also ask:\*\*[\s\S]*$/, "").trim();
}

// ── Render text with **bold** and newlines ────────
function FormattedText({ text }) {
  if (!text) return null;

  const clean = stripFollowUpBlock(text);
  const html = clean
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\n/g, "<br/>");

  return (
    <div
      className="message-text"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

// ── Typing effect component ───────────────────────
function TypewriterText({ text, onDone }) {
  const [displayed, setDisplayed] = React.useState("");
  const [done, setDone]           = React.useState(false);
  const indexRef = React.useRef(0);

  // Strip follow-up block before typing so raw "- Q1\n- Q2" never shows
  const cleanText = React.useMemo(() => stripFollowUpBlock(text), [text]);

  React.useEffect(() => {
    if (!cleanText) return;
    setDisplayed("");
    setDone(false);
    indexRef.current = 0;

    const interval = setInterval(() => {
      indexRef.current += 3;
      if (indexRef.current >= cleanText.length) {
        setDisplayed(cleanText);
        setDone(true);
        clearInterval(interval);
        if (onDone) onDone();
      } else {
        setDisplayed(cleanText.slice(0, indexRef.current));
      }
    }, 16); // ~60fps

    return () => clearInterval(interval);
  }, [cleanText]);

  if (done) return <FormattedText text={text} />;

  return (
    <div className="message-text" style={{ whiteSpace: "pre-wrap" }}>
      {displayed}
      <span className="cursor-blink">▌</span>
    </div>
  );
}

// ── Follow-up suggestions ─────────────────────────
// Parses "💡 **You might also ask:**\n- Q1\n- Q2\n- Q3" from answer text
function FollowUpSuggestions({ text, onSuggest }) {
  const match = text && text.match(/💡 \*\*You might also ask:\*\*\n([\s\S]*?)$/);
  if (!match) return null;

  const questions = match[1]
    .split("\n")
    .map(line => line.replace(/^-\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 3);

  if (questions.length === 0) return null;

  return (
    <div className="follow-up-suggestions">
      <span className="follow-up-label">💡 You might also ask:</span>
      {questions.map((q, i) => (
        <button
          key={i}
          className="follow-up-btn"
          onClick={() => onSuggest(q)}
        >
          {q}
        </button>
      ))}
    </div>
  );
}

// ── Single message ────────────────────────────────
function Message({ msg, isLatest, onSuggest }) {
  const isUser = msg.role === "user";
  return (
    <div className={`message ${isUser ? "user" : "assistant"}`}>
      <div className="message-avatar">
        {isUser ? "U" : "AI"}
      </div>
      <div className="message-content">
        {isUser ? (
          <div className="message-text">{msg.text}</div>
        ) : isLatest && !msg.fromHistory ? (
          // Latest AI message: typewriter effect (strips follow-up text while typing)
          <TypewriterText text={msg.text} />
        ) : (
          // History messages: formatted (strips follow-up text from display)
          <FormattedText text={msg.text} />
        )}

        {/* Chart always BELOW text */}
        {msg.chartData && <ChartWidget chartData={msg.chartData} />}

        {/* Follow-up buttons always at the VERY BOTTOM */}
        {!isUser && onSuggest && (
          <FollowUpSuggestions text={msg.text} onSuggest={onSuggest} />
        )}
      </div>
    </div>
  );
}

// ── Typing indicator ──────────────────────────────
function Typing() {
  return (
    <div className="message assistant">
      <div className="message-avatar">AI</div>
      <div className="message-content">
        <div className="typing">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>
  );
}

// ── Upload zone ───────────────────────────────────
function UploadZone({ onUploaded }) {
  const [dragging, setDragging] = React.useState(false);
  const [loading,  setLoading]  = React.useState(false);
  const [error,    setError]    = React.useState("");
  const inputRef = React.useRef(null);

  async function handleFile(file) {
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const data = await apiUpload(file);
      if (!data.success) { setError(data.error); return; }
      onUploaded(data.dataset, data.auto_summary || null);
    } catch (e) {
      setError("Upload failed. Check backend connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="upload-zone">
      {error && <div className="error-msg" style={{maxWidth:480,width:"100%",marginBottom:16}}>{error}</div>}
      <div
        className={`upload-box ${dragging ? "drag-over" : ""}`}
        onDragOver={e => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]); }}
      >
        <div className="upload-icon">📂</div>
        <h3>{loading ? "Uploading..." : "Upload your file"}</h3>
        <p>Drag & drop a CSV, Excel, or PDF file here<br/>or click to browse</p>
        {!loading && (
          <button
            className="btn btn-outline"
            onClick={() => inputRef.current.click()}
          >
            Choose File
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.xlsx,.xls,.pdf"
          style={{ display: "none" }}
          onChange={e => handleFile(e.target.files[0])}
          disabled={loading}
        />
      </div>
    </div>
  );
}

// ── Chat area ─────────────────────────────────────
function ChatArea({ dataset, autoSummary }) {
  const [messages,   setMessages]   = React.useState([]);
  const [question,   setQuestion]   = React.useState("");
  const [loading,    setLoading]    = React.useState(false);
  const [histLoaded, setHistLoaded] = React.useState(false);
  const bottomRef = React.useRef(null);

  React.useEffect(() => {
    setMessages([]);
    setHistLoaded(false);
    if (!dataset) return;

    apiGetHistory(dataset.id).then(data => {
      if (data.success && data.history.length > 0) {
        const loaded = data.history.flatMap(h => [
          { role: "user",      text: h.question, fromHistory: true },
          { role: "assistant", text: h.answer, fromHistory: true,
            chartData: h.chart_data ? JSON.parse(h.chart_data) : null },
        ]);
        setMessages(loaded);
      } else if (autoSummary) {
        setMessages([{
          role: "assistant",
          text: autoSummary,
          fromHistory: false,
        }]);
      }
      setHistLoaded(true);
    });
  }, [dataset?.id]);

  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function sendQuestion(q) {
    const questionText = (q || question).trim();
    if (!questionText || loading) return;

    setMessages(prev => [...prev, { role: "user", text: questionText }]);
    setQuestion("");
    setLoading(true);

    try {
      const data = await apiQuery(questionText, dataset.id);
      if (!data.success) {
        setMessages(prev => [...prev, { role: "assistant", text: `Error: ${data.error}`, fromHistory: false }]);
      } else {
        setMessages(prev => [...prev, {
          role:        "assistant",
          text:        data.answer,
          chartData:   data.chart_data || null,
          fromHistory: false,
        }]);
      }
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", text: "Could not connect to backend.", fromHistory: false }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendQuestion(); }
  }

  return (
    <div className="chat-area">
      <div className="chat-messages">
        {messages.length === 0 && histLoaded && (
          <div className="empty-state">
            <h3>Ask anything about your data</h3>
            <p>Try: "What is the average sepal length?" or "Show me the top species" or "Plot petal length vs petal width"</p>
          </div>
        )}
        {messages.map((msg, i) => (
          <Message
            key={i}
            msg={msg}
            isLatest={i === messages.length - 1}
            onSuggest={msg.role === "assistant" ? (q) => sendQuestion(q) : null}
          />
        ))}
        {loading && <Typing />}
        <div ref={bottomRef} />
      </div>

      <div className="chat-input-area">
        <div className="chat-input-wrap">
          <textarea
            rows={1}
            placeholder="Ask a question about your data..."
            value={question}
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={handleKey}
            disabled={loading}
          />
          <button className="btn-send" onClick={() => sendQuestion()} disabled={loading || !question.trim()}>
            {loading ? "..." : "Send"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Dashboard (main layout) ───────────────────────
function Dashboard({ user, onLogout }) {
  const [datasets,      setDatasets]      = React.useState([]);
  const [activeDataset, setActiveDataset] = React.useState(null);
  const [showUpload,    setShowUpload]    = React.useState(false);
  const [autoSummary,   setAutoSummary]   = React.useState(null);

  React.useEffect(() => {
    apiGetDatasets().then(data => {
      if (data.success) setDatasets(data.datasets);
    });
  }, []);

  function handleUploaded(dataset, summary) {
    setDatasets(prev => [dataset, ...prev]);
    setActiveDataset(dataset);
    setAutoSummary(summary || null);
    setShowUpload(false);
  }

  function handleSelectDataset(d) {
    setActiveDataset(d);
    setAutoSummary(null);
    setShowUpload(false);
  }

  async function handleDelete(e, id) {
    e.stopPropagation();
    if (!confirm("Delete this dataset and its chat history?")) return;
    const data = await apiDeleteDataset(id);
    if (data.success) {
      setDatasets(prev => prev.filter(d => d.id !== id));
      if (activeDataset?.id === id) { setActiveDataset(null); setAutoSummary(null); }
    }
  }

  function handleLogout() {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    onLogout();
  }

  const showChat = activeDataset && !showUpload;

  return (
    <div className="app-layout">
      {/* Sidebar */}
      <div className="sidebar">
        <div className="sidebar-logo">
          <h2>TalkWithData</h2>
          <p>AI-powered CSV analysis</p>
        </div>

        <div className="sidebar-section">
          <button
            className="btn btn-outline"
            style={{width:"100%",marginBottom:16}}
            onClick={() => { setShowUpload(true); setActiveDataset(null); setAutoSummary(null); }}
          >
            + Upload File
          </button>

          <h3>Your Datasets</h3>

          {datasets.length === 0 && (
            <p style={{fontSize:13,color:"var(--text2)",padding:"8px 8px"}}>No datasets yet</p>
          )}

          {datasets.map(d => (
            <div
              key={d.id}
              className={`dataset-item ${activeDataset?.id === d.id ? "active" : ""}`}
              onClick={() => handleSelectDataset(d)}
            >
              <div className="dataset-item-info">
                <div className="dataset-item-name">{d.filename}</div>
                <div className="dataset-item-meta">{d.row_count?.toLocaleString()} rows · {d.column_count} cols</div>
              </div>
              <button className="btn btn-danger" onClick={e => handleDelete(e, d.id)}>✕</button>
            </div>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="user-info">
            <span>{user.username}</span>
            <button className="btn btn-outline" style={{fontSize:12,padding:"5px 10px"}} onClick={handleLogout}>
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="main-content">
        {showUpload && (
          <>
            <div className="main-header">
              <div>
                <h2>Upload Dataset</h2>
                <p>Supports CSV, Excel (.xlsx), and PDF files</p>
              </div>
            </div>
            <UploadZone onUploaded={handleUploaded} />
          </>
        )}

        {showChat && (
          <>
            <div className="main-header">
              <div>
                <h2>{activeDataset.filename}</h2>
                <p>{activeDataset.row_count?.toLocaleString()} rows · {activeDataset.column_count} columns</p>
              </div>
            </div>
            <ChatArea dataset={activeDataset} autoSummary={autoSummary} />
          </>
        )}

        {!showUpload && !showChat && (
          <div className="empty-state" style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
            <h3>Select a dataset</h3>
            <p>Choose a dataset from the sidebar or upload a new file to get started</p>
            <button
              className="btn btn-primary"
              style={{marginTop:20,width:"auto",padding:"10px 24px"}}
              onClick={() => setShowUpload(true)}
            >
              Upload File
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
