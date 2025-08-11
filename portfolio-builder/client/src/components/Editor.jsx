import { useEffect, useMemo, useRef, useState } from 'react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import html2pdf from 'html2pdf.js';
import { addSection, deleteSection, fetchSections, saveSections } from '../api';

function SortableSection({ section, onChange, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };
  return (
    <div ref={setNodeRef} style={style} className="section-card">
      <div className="section-header" {...attributes} {...listeners}>
        <span className="drag-handle">⋮⋮</span>
        <input
          className="title-input"
          value={section.title}
          onChange={(e) => onChange({ ...section, title: e.target.value })}
        />
        <button className="danger" onClick={() => onDelete(section.id)}>Delete</button>
      </div>
      <textarea
        className="content-input"
        rows={5}
        value={section.content}
        onChange={(e) => onChange({ ...section, content: e.target.value })}
      />
    </div>
  );
}

export default function Editor() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const previewRef = useRef(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await fetchSections();
        setSections(list);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const ids = useMemo(() => sections.map((s) => s.id), [sections]);

  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = sections.findIndex((s) => s.id === active.id);
    const newIndex = sections.findIndex((s) => s.id === over.id);
    const reordered = arrayMove(sections, oldIndex, newIndex);
    setSections(reordered);
    setSaving(true);
    await saveSections(reordered);
    setSaving(false);
  };

  const handleChange = async (updated) => {
    const next = sections.map((s) => (s.id === updated.id ? updated : s));
    setSections(next);
    setSaving(true);
    await saveSections(next);
    setSaving(false);
  };

  const handleDelete = async (id) => {
    const next = sections.filter((s) => s.id !== id);
    setSections(next);
    setSaving(true);
    await deleteSection(id);
    await saveSections(next);
    setSaving(false);
  };

  const handleAdd = async () => {
    if (!newTitle.trim()) return;
    const created = await addSection(newTitle.trim(), newContent);
    const next = [...sections, created];
    setSections(next);
    setNewTitle('');
    setNewContent('');
    setSaving(true);
    await saveSections(next);
    setSaving(false);
  };

  const handleExport = () => {
    const element = previewRef.current;
    if (!element) return;
    const opt = {
      margin: 0.5,
      filename: 'portfolio.pdf',
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' },
    };
    html2pdf().from(element).set(opt).save();
  };

  if (loading) return <div className="center">Loading…</div>;

  return (
    <div className="editor-layout">
      <div className="toolbar">
        <div className="toolbar-left">
          <input
            placeholder="New section title"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
          />
          <button className="primary" onClick={handleAdd}>Add Section</button>
        </div>
        <div className="toolbar-right">
          <button onClick={handleExport}>Export PDF</button>
          {saving && <span className="saving">Saving…</span>}
        </div>
      </div>

      <div className="workspace">
        <div className="editor-panel">
          <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={ids} strategy={verticalListSortingStrategy}>
              {sections.map((section) => (
                <SortableSection
                  key={section.id}
                  section={section}
                  onChange={handleChange}
                  onDelete={handleDelete}
                />
              ))}
            </SortableContext>
          </DndContext>
        </div>

        <div className="preview-panel" ref={previewRef}>
          <div className="portfolio">
            {sections.map((s) => (
              <section key={s.id} className="portfolio-section">
                <h3>{s.title}</h3>
                <pre>{s.content}</pre>
              </section>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}