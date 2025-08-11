import { useEffect, useMemo, useRef, useState } from 'react'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core'
import { SortableContext, arrayMove, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { savePortfolio, loadPortfolio } from '../services/api'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'
import clsx from 'clsx'

function DragItem({ id, title, content, onChange, onRemove, attributes, listeners, isDragging }) {
  return (
    <div className={clsx('card p-4', isDragging && 'ring-2 ring-brand')}
      {...attributes}
      {...listeners}
    >
      <div className="flex items-start gap-3">
        <div className="mt-2 cursor-grab select-none" title="Drag">⋮⋮</div>
        <div className="flex-1 space-y-3">
          <input
            className="input"
            placeholder="Section title"
            value={title}
            onChange={(e) => onChange({ title: e.target.value, content })}
          />
          <textarea
            className="input min-h-24"
            placeholder="Section content (Markdown or plain text)"
            value={content}
            onChange={(e) => onChange({ title, content: e.target.value })}
          />
        </div>
        <button className="btn-outline" onClick={onRemove}>Remove</button>
      </div>
    </div>
  )
}

function SortableItem(props) {
  const { useSortable } = require('@dnd-kit/sortable')
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.id })
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  }
  return (
    <div ref={setNodeRef} style={style}>
      <DragItem {...props} attributes={attributes} listeners={listeners} isDragging={isDragging} />
    </div>
  )
}

export default function Builder() {
  const [items, setItems] = useState([])
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const sensors = useSensors(useSensor(PointerSensor))
  const previewRef = useRef(null)

  useEffect(() => {
    async function init() {
      try {
        const data = await loadPortfolio()
        if (Array.isArray(data?.sections)) {
          setItems(data.sections)
        } else {
          setItems([
            { id: crypto.randomUUID(), title: 'About Me', content: 'Passionate developer with a love for clean UI.' },
            { id: crypto.randomUUID(), title: 'Experience', content: 'Company A — Frontend Engineer (2021–present)\nCompany B — Intern (2020)' },
            { id: crypto.randomUUID(), title: 'Projects', content: 'Project X, Project Y' },
            { id: crypto.randomUUID(), title: 'Skills', content: 'React, TypeScript, PHP, MySQL' },
            { id: crypto.randomUUID(), title: 'Contact', content: 'me@example.com' },
          ])
        }
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  function handleDragEnd(event) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = items.findIndex((i) => i.id === active.id)
    const newIndex = items.findIndex((i) => i.id === over.id)
    setItems((prev) => arrayMove(prev, oldIndex, newIndex))
  }

  function updateItem(id, patch) {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)))
  }

  function removeItem(id) {
    setItems((prev) => prev.filter((i) => i.id !== id))
  }

  function addItem() {
    setItems((prev) => [
      ...prev,
      { id: crypto.randomUUID(), title: 'New Section', content: '' },
    ])
  }

  async function handleSave() {
    setSaving(true)
    try {
      await savePortfolio({ sections: items })
    } finally {
      setSaving(false)
    }
  }

  async function handleExportPDF() {
    const element = previewRef.current
    if (!element) return
    const canvas = await html2canvas(element, { scale: 2, backgroundColor: '#ffffff' })
    const imgData = canvas.toDataURL('image/png')
    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageWidth = pdf.internal.pageSize.getWidth()
    const pageHeight = pdf.internal.pageSize.getHeight()

    const imgWidth = pageWidth
    const imgHeight = (canvas.height * imgWidth) / canvas.width

    let position = 0
    let remainingHeight = imgHeight

    const pageCanvasHeight = (canvas.height * pageWidth) / canvas.width

    if (imgHeight <= pageHeight) {
      pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight)
    } else {
      const pageCount = Math.ceil(imgHeight / pageHeight)
      for (let i = 0; i < pageCount; i++) {
        if (i > 0) pdf.addPage()
        pdf.addImage(imgData, 'PNG', 0, -position, imgWidth, imgHeight)
        position += pageHeight
        remainingHeight -= pageHeight
      }
    }

    pdf.save('portfolio.pdf')
  }

  const preview = useMemo(() => (
    <div className="prose max-w-none">
      {items.map((s) => (
        <section key={s.id} className="mb-6">
          <h2 className="text-xl font-semibold border-b pb-2 mb-2">{s.title}</h2>
          <pre className="whitespace-pre-wrap font-sans text-gray-700">{s.content}</pre>
        </section>
      ))}
    </div>
  ), [items])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">Loading...</div>
    )
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b bg-white/80 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between">
          <div className="font-semibold">Portfolio Builder</div>
          <div className="flex items-center gap-2">
            <button className="btn-outline" onClick={addItem}>Add section</button>
            <button className="btn-outline" onClick={handleSave} disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
            <button className="btn" onClick={handleExportPDF}>Export PDF</button>
            <button className="btn-outline" onClick={() => { localStorage.removeItem('auth_token'); location.href='/' }}>Logout</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-4">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-4">
                {items.map((item) => (
                  <SortableItem
                    key={item.id}
                    id={item.id}
                    title={item.title}
                    content={item.content}
                    onChange={(patch) => updateItem(item.id, patch)}
                    onRemove={() => removeItem(item.id)}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        </div>
        <div>
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4">Live preview</h2>
            <div ref={previewRef} className="bg-white p-6 rounded-lg border">
              <div className="text-center mb-6">
                <h1 className="text-3xl font-bold">Your Name</h1>
                <p className="text-gray-500">Role or tagline</p>
              </div>
              {preview}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}