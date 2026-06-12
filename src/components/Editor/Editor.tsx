import { useEffect, useRef, useCallback, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Highlight from '@tiptap/extension-highlight'
import Typography from '@tiptap/extension-typography'
import TaskList from '@tiptap/extension-task-list'
import TaskItem from '@tiptap/extension-task-item'
import Link from '@tiptap/extension-link'
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight'
import CharacterCount from '@tiptap/extension-character-count'
import { common, createLowlight } from 'lowlight'
import Toolbar from './Toolbar'
import type { Store } from '../../store/useStore'
import { Pin, Tag, MoreHorizontal } from 'lucide-react'

const lowlight = createLowlight(common)

// Slash command menu items
const SLASH_ITEMS = [
  { label: '标题 1', icon: 'H1', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().toggleHeading({ level: 1 }).run() },
  { label: '标题 2', icon: 'H2', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().toggleHeading({ level: 2 }).run() },
  { label: '标题 3', icon: 'H3', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().toggleHeading({ level: 3 }).run() },
  { label: '无序列表', icon: '•', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().toggleBulletList().run() },
  { label: '有序列表', icon: '1.', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().toggleOrderedList().run() },
  { label: '任务列表', icon: '☑', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().toggleTaskList().run() },
  { label: '代码块', icon: '</>', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().toggleCodeBlock().run() },
  { label: '引用块', icon: '"', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().toggleBlockquote().run() },
  { label: '分割线', icon: '—', command: (editor: ReturnType<typeof useEditor>) => editor?.chain().focus().setHorizontalRule().run() },
]

interface Props {
  store: Store
}

export default function EditorPane({ store }: Props) {
  const { activeNote, updateNote } = store
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [showSlash, setShowSlash] = useState(false)
  const [slashIndex, setSlashIndex] = useState(0)
  const [slashPos, setSlashPos] = useState({ top: 0, left: 0 })
  const [tagInput, setTagInput] = useState('')
  const [showTagInput, setShowTagInput] = useState(false)

  const debounceSave = useCallback((id: string, content: string, title: string) => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      updateNote(id, { content, title })
    }, 800)
  }, [updateNote])

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      Placeholder.configure({ placeholder: '开始书写… 输入 / 插入内容块' }),
      Highlight.configure({ multicolor: true }),
      Typography,
      TaskList,
      TaskItem.configure({ nested: true }),
      Link.configure({ openOnClick: false }),
      CodeBlockLowlight.configure({ lowlight }),
      CharacterCount,
    ],
    content: activeNote?.content ?? '',
    onUpdate: ({ editor }) => {
      if (!activeNote) return
      const content = editor.getHTML()
      // Extract title from first heading or paragraph
      const firstLine = editor.getText().split('\n')[0]?.trim() || '无标题笔记'
      const title = firstLine.slice(0, 60)
      debounceSave(activeNote.id, content, title)

      // Slash command detection
      const { from } = editor.state.selection
      const textBefore = editor.state.doc.textBetween(Math.max(0, from - 30), from)
      if (textBefore.endsWith('/')) {
        const coords = editor.view.coordsAtPos(from)
        const editorEl = editor.view.dom.getBoundingClientRect()
        setSlashPos({ top: coords.bottom - editorEl.top + 8, left: coords.left - editorEl.left })
        setShowSlash(true)
        setSlashIndex(0)
      } else {
        setShowSlash(false)
      }
    },
    editorProps: {
      attributes: { class: 'prose max-w-none px-12 py-10 min-h-full focus:outline-none' },
    },
  })

  // Sync content when active note changes
  useEffect(() => {
    if (!editor || !activeNote) return
    const current = editor.getHTML()
    if (current !== activeNote.content) {
      editor.commands.setContent(activeNote.content ?? '', false)
    }
  }, [activeNote?.id])

  // Slash command keyboard handler
  useEffect(() => {
    if (!showSlash || !editor) return
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); setSlashIndex(i => (i + 1) % SLASH_ITEMS.length) }
      if (e.key === 'ArrowUp') { e.preventDefault(); setSlashIndex(i => (i - 1 + SLASH_ITEMS.length) % SLASH_ITEMS.length) }
      if (e.key === 'Enter') {
        e.preventDefault()
        applySlash(slashIndex)
      }
      if (e.key === 'Escape') setShowSlash(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [showSlash, slashIndex, editor])

  const applySlash = (index: number) => {
    if (!editor) return
    // Delete the "/" character
    editor.chain().focus().deleteRange({
      from: editor.state.selection.from - 1,
      to: editor.state.selection.from,
    }).run()
    SLASH_ITEMS[index].command(editor)
    setShowSlash(false)
  }

  const addTag = () => {
    if (!activeNote || !tagInput.trim()) return
    const tag = tagInput.trim()
    if (!activeNote.tags.includes(tag)) {
      updateNote(activeNote.id, { tags: [...activeNote.tags, tag] })
    }
    setTagInput('')
    setShowTagInput(false)
  }

  const removeTag = (tag: string) => {
    if (!activeNote) return
    updateNote(activeNote.id, { tags: activeNote.tags.filter(t => t !== tag) })
  }

  if (!activeNote) {
    return (
      <div className="flex-1 flex items-center justify-center bg-zinc-950">
        <div className="text-center text-zinc-600">
          <p className="text-4xl mb-3">📝</p>
          <p className="text-sm">选择一篇笔记或新建一篇</p>
        </div>
      </div>
    )
  }

  const wordCount = editor?.storage.characterCount?.words() ?? 0
  const charCount = editor?.storage.characterCount?.characters() ?? 0

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-zinc-950">
      {/* Toolbar */}
      {editor && <Toolbar editor={editor} />}

      {/* Meta bar */}
      <div className="flex items-center gap-3 px-12 py-2 border-b border-zinc-800/60">
        {/* Tags */}
        <div className="flex items-center gap-1.5 flex-wrap flex-1">
          <Tag size={12} className="text-zinc-600" />
          {activeNote.tags.map(tag => (
            <span
              key={tag}
              onClick={() => removeTag(tag)}
              className="px-2 py-0.5 rounded-full text-xs bg-violet-600/20 text-violet-300 cursor-pointer hover:bg-red-500/20 hover:text-red-300 transition-colors"
              title="点击删除"
            >
              {tag}
            </span>
          ))}
          {showTagInput ? (
            <input
              autoFocus
              type="text"
              value={tagInput}
              onChange={e => setTagInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') addTag(); if (e.key === 'Escape') setShowTagInput(false) }}
              onBlur={() => setShowTagInput(false)}
              placeholder="输入标签..."
              className="bg-transparent text-xs text-zinc-300 outline-none w-20 border-b border-zinc-600"
            />
          ) : (
            <button
              onClick={() => setShowTagInput(true)}
              className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
            >
              + 标签
            </button>
          )}
        </div>

        {/* Pin + stats */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="text-xs text-zinc-700">{wordCount} 词 · {charCount} 字符</span>
          <button
            onClick={() => updateNote(activeNote.id, { isPinned: !activeNote.isPinned })}
            className={`p-1 rounded transition-colors ${activeNote.isPinned ? 'text-violet-400' : 'text-zinc-700 hover:text-zinc-400'}`}
            title={activeNote.isPinned ? '取消固定' : '固定笔记'}
          >
            <Pin size={13} />
          </button>
          <button className="p-1 rounded text-zinc-700 hover:text-zinc-400 transition-colors">
            <MoreHorizontal size={13} />
          </button>
        </div>
      </div>

      {/* Editor area */}
      <div className="flex-1 overflow-y-auto relative">
        <EditorContent editor={editor} className="min-h-full" />

        {/* Slash command menu */}
        {showSlash && (
          <div
            className="absolute z-50 bg-zinc-800 border border-zinc-700 rounded-xl shadow-xl py-1 w-48"
            style={{ top: slashPos.top, left: slashPos.left }}
          >
            {SLASH_ITEMS.map((item, i) => (
              <button
                key={item.label}
                onMouseDown={e => { e.preventDefault(); applySlash(i) }}
                className={`w-full flex items-center gap-3 px-3 py-2 text-sm transition-colors ${
                  i === slashIndex
                    ? 'bg-violet-600/30 text-violet-200'
                    : 'text-zinc-300 hover:bg-zinc-700'
                }`}
              >
                <span className="w-6 text-center font-mono text-xs text-zinc-500">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
