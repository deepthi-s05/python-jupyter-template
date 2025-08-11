/* global React, ReactDOM, Sortable, html2pdf */

const { useEffect, useRef, useState, useMemo } = React;

function api(path, options = {}) {
  return fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  }).then(async (r) => {
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || 'Request failed');
    return data;
  });
}

const SECTION_DEFS = {
  about: {
    name: 'About Me',
    default: { heading: 'About Me', body: 'Write a short bio here...' },
  },
  projects: {
    name: 'Projects',
    default: { heading: 'Projects', items: [
      { title: 'Project A', description: 'What it does and your impact.' },
      { title: 'Project B', description: 'Key features and stack.' },
    ]},
  },
  skills: {
    name: 'Skills',
    default: { heading: 'Skills', items: ['JavaScript', 'React', 'PHP', 'CSS'] },
  },
  contact: {
    name: 'Contact',
    default: { heading: 'Contact', email: 'you@example.com', phone: '', website: '' },
  },
};

function uid() {
  return 's_' + Math.random().toString(36).slice(2, 9);
}

function Header({ user, onSave, onExport, onLogout, saving }) {
  return (
    <div className="header">
      <div className="logo">
        <div className="badge">PB</div>
        <div>Portfolio Builder</div>
      </div>
      <div className="actions">
        <div className="helper">Signed in as {user.username}</div>
        <button className="button" onClick={onLogout}>Logout</button>
        <button className="button" onClick={onSave} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
        <button className="button success" onClick={onExport}>Export PDF</button>
      </div>
    </div>
  );
}

function Sidebar({ onAdd }) {
  return (
    <div className="panel sidebar">
      <h3>Sections</h3>
      <div id="templates">
        {Object.entries(SECTION_DEFS).map(([type, def]) => (
          <div key={type} className="template-item" data-type={type} draggable>
            <div className="title">{def.name}</div>
            <div className="desc">Drag onto the canvas or click to add.</div>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <button className="button" onClick={() => onAdd(type)}>Add</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function AboutEditor({ data, onChange }) {
  return (
    <div>
      <input className="input" value={data.heading} onChange={(e) => onChange({ ...data, heading: e.target.value })} />
      <textarea value={data.body} onChange={(e) => onChange({ ...data, body: e.target.value })} />
    </div>
  );
}

function ProjectsEditor({ data, onChange }) {
  const updateItem = (idx, item) => {
    const next = data.items.slice();
    next[idx] = item;
    onChange({ ...data, items: next });
  };
  const addItem = () => onChange({ ...data, items: [...data.items, { title: 'New Project', description: '' }] });
  const removeItem = (idx) => onChange({ ...data, items: data.items.filter((_, i) => i !== idx) });

  return (
    <div>
      <input className="input" value={data.heading} onChange={(e) => onChange({ ...data, heading: e.target.value })} />
      {data.items.map((it, i) => (
        <div key={i} className="panel" style={{ padding: 12, marginTop: 8 }}>
          <input className="input" placeholder="Title" value={it.title} onChange={(e) => updateItem(i, { ...it, title: e.target.value })} />
          <textarea placeholder="Description" value={it.description} onChange={(e) => updateItem(i, { ...it, description: e.target.value })} />
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button className="button" onClick={() => removeItem(i)}>Remove</button>
          </div>
        </div>
      ))}
      <button className="button" onClick={addItem} style={{ marginTop: 8 }}>Add Project</button>
    </div>
  );
}

function SkillsEditor({ data, onChange }) {
  const [value, setValue] = useState('');
  const add = () => {
    const v = value.trim();
    if (!v) return;
    onChange({ ...data, items: [...data.items, v] });
    setValue('');
  };
  const remove = (idx) => onChange({ ...data, items: data.items.filter((_, i) => i !== idx) });
  return (
    <div>
      <input className="input" value={data.heading} onChange={(e) => onChange({ ...data, heading: e.target.value })} />
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <input className="input" placeholder="Add skill" value={value} onChange={(e) => setValue(e.target.value)} />
        <button className="button" onClick={add}>Add</button>
      </div>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
        {data.items.map((s, i) => (
          <span key={i} className="button" onClick={() => remove(i)}>{s} ✕</span>
        ))}
      </div>
    </div>
  );
}

function ContactEditor({ data, onChange }) {
  return (
    <div>
      <input className="input" placeholder="Heading" value={data.heading} onChange={(e) => onChange({ ...data, heading: e.target.value })} />
      <div className="form-row">
        <input className="input" placeholder="Email" value={data.email} onChange={(e) => onChange({ ...data, email: e.target.value })} />
        <input className="input" placeholder="Phone" value={data.phone} onChange={(e) => onChange({ ...data, phone: e.target.value })} />
        <input className="input" placeholder="Website" value={data.website} onChange={(e) => onChange({ ...data, website: e.target.value })} />
      </div>
    </div>
  );
}

function SectionEditor({ section, onChange, onRemove }) {
  const { type, data } = section;
  const title = SECTION_DEFS[type]?.name || type;

  return (
    <div className="section-card" data-id={section.id}>
      <div className="section-header">
        <div>✥ {title}</div>
        <div className="section-controls">
          <span className="helper">drag</span>
          <button className="button" onClick={onRemove}>Delete</button>
        </div>
      </div>
      {type === 'about' && <AboutEditor data={data} onChange={(d) => onChange({ ...section, data: d })} />}
      {type === 'projects' && <ProjectsEditor data={data} onChange={(d) => onChange({ ...section, data: d })} />}
      {type === 'skills' && <SkillsEditor data={data} onChange={(d) => onChange({ ...section, data: d })} />}
      {type === 'contact' && <ContactEditor data={data} onChange={(d) => onChange({ ...section, data: d })} />}
    </div>
  );
}

function Canvas({ sections, setSections }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const sortable = new Sortable(canvasRef.current, {
      animation: 150,
      handle: '.section-header',
      ghostClass: 'drag-ghost',
      onEnd: (evt) => {
        const newOrder = sections.slice();
        const [moved] = newOrder.splice(evt.oldIndex, 1);
        newOrder.splice(evt.newIndex, 0, moved);
        setSections(newOrder);
      },
    });
    return () => sortable.destroy();
  }, [sections, setSections]);

  return (
    <div className="panel canvas" id="portfolio-canvas" ref={canvasRef}>
      {sections.length === 0 && (
        <div className="helper">Drag sections here or click Add in the sidebar.</div>
      )}
      {sections.map((s, idx) => (
        <SectionEditor
          key={s.id}
          section={s}
          onChange={(next) => {
            const arr = sections.slice();
            arr[idx] = next;
            setSections(arr);
          }}
          onRemove={() => setSections(sections.filter((x) => x.id !== s.id))}
        />
      ))}
    </div>
  );
}

function Builder({ user }) {
  const [sections, setSections] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api('/api/layout.php', { method: 'GET' })
      .then((r) => setSections((r.layout || []).map((s) => ({...s, id: s.id || uid()}))))
      .catch(() => {});
  }, []);

  const onAdd = (type) => {
    const def = SECTION_DEFS[type];
    if (!def) return;
    setSections((prev) => [...prev, { id: uid(), type, data: JSON.parse(JSON.stringify(def.default)) }]);
  };

  const onSave = async () => {
    try {
      setSaving(true);
      const payload = sections.map(({ id, type, data }) => ({ id, type, data }));
      await api('/api/layout.php', { method: 'POST', body: JSON.stringify({ layout: payload }) });
    } catch (e) {
      alert(e.message);
    } finally {
      setSaving(false);
    }
  };

  const onExport = async () => {
    const element = document.getElementById('portfolio-canvas');
    const opt = {
      margin:       0.5,
      filename:     'portfolio.pdf',
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2, useCORS: true },
      jsPDF:        { unit: 'in', format: 'letter', orientation: 'portrait' }
    };
    await html2pdf().set(opt).from(element).save();
  };

  const onLogout = async () => {
    await api('/api/logout.php', { method: 'POST' }).catch(() => {});
    window.location.reload();
  };

  return (
    <>
      <Header user={user} onSave={onSave} onExport={onExport} onLogout={onLogout} saving={saving} />
      <div className="container">
        <Sidebar onAdd={onAdd} />
        <Canvas sections={sections} setSections={setSections} />
      </div>
    </>
  );
}

function Login({ onAuthed }) {
  const [username, setUsername] = useState('demo');
  const [password, setPassword] = useState('demo123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await api('/api/login.php', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      onAuthed(res.user);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-title">Welcome back</div>
      <div className="login-sub">Sign in to build and save your portfolio layout.</div>
      <form onSubmit={submit}>
        <div className="form-row">
          <label>Username</label>
          <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} />
        </div>
        <div className="form-row">
          <label>Password</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <div className="error">{error}</div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <button className="button primary" type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign In'}</button>
        </div>
        <div className="helper" style={{ marginTop: 8 }}>Demo: demo / demo123</div>
      </form>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/api/me.php')
      .then((r) => { if (r.authenticated) setUser(r.user); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="helper" style={{ padding: 24 }}>Loading…</div>;
  if (!user) return <Login onAuthed={setUser} />;
  return <Builder user={user} />;
}

ReactDOM.createRoot(document.getElementById('root')).render(<App />);