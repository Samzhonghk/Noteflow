import { useState } from 'react'
import { Search, Plus, Folder, FileText, Pin, Trash2, ChevronRight, ChevronDown, Hash } from 'lucide-react'
import type { Store } from '../../store/useStore'

interface Props {
  store: Store
}

function timeAgo(ts: number) {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return '刚刚'
  if (m < 60) return `${m}分钟前`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}小时前`
  return `${Math.floor(h / 24)}天前`
}

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

export default function Sidebar({ store }: Props) {
  const {
    notes, folders, filteredNotes, activeNoteId, activeFolderId,
    searchQuery, setSearchQuery, setActiveFolderId, setActiveNoteId,
    createNote, deleteNote,
  } = store

  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['inbox']))
  const [hoveredNote, setHoveredNote] = useState<string | null>(null)

  const toggleFolder = (id: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const rootFolders = folders.filter(f => f.parentId === null)

  const noteCountInFolder = (folderId: string) =>
    notes.filter(n => n.folderId === folderId).length

  const allNotesCount = notes.length

  return (
    <aside className="flex flex-col h-full bg-zinc-900 border-r border-zinc-800 select-none" style={{ width: 260 }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <span className="text-sm font-semibold text-zinc-300 tracking-wide">NoteFlow</span>
        <button
          onClick={() => createNote()}
          className="p-1.5 rounded-md hover:bg-violet-600 text-zinc-400 hover:text-white transition-colors"
          title="新建笔记"
        >
          <Plus size={16} />
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pb-3">
        <div className="flex items-center gap-2 bg-zinc-800 rounded-lg px-3 py-2">
          <Search size={14} className="text-zinc-500 shrink-0" />
          <input
            type="text"
            placeholder="搜索笔记..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="bg-transparent text-sm text-zinc-200 placeholder-zinc-500 outline-none w-full"
          />
        </div>
      </div>

      {/* Folder tree */}
      <div className="px-2 mb-2">
        {/* All notes */}
        <button
          onClick={() => { setActiveFolderId(null); setSearchQuery('') }}
          className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
            activeFolderId === null && !searchQuery
              ? 'bg-violet-600/20 text-violet-300'
              : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
          }`}
        >
          <FileText size={14} />
          <span className="flex-1 text-left">全部笔记</span>
          <span className="text-xs text-zinc-600">{allNotesCount}</span>
        </button>

        {/* Folders */}
        {rootFolders.map(folder => (
          <div key={folder.id}>
            <button
              onClick={() => {
                toggleFolder(folder.id)
                setActiveFolderId(folder.id)
                setSearchQuery('')
              }}
              className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-sm transition-colors ${
                activeFolderId === folder.id
                  ? 'bg-violet-600/20 text-violet-300'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
              }`}
            >
              {expandedFolders.has(folder.id)
                ? <ChevronDown size={12} className="shrink-0" />
                : <ChevronRight size={12} className="shrink-0" />
              }
              <span>{folder.icon}</span>
              <span className="flex-1 text-left">{folder.name}</span>
              <span className="text-xs text-zinc-600">{noteCountInFolder(folder.id)}</span>
            </button>
          </div>
        ))}

        {/* Tags label */}
        <div className="flex items-center gap-2 px-2 py-1.5 mt-2">
          <Hash size={13} className="text-zinc-600" />
          <span className="text-xs text-zinc-600 uppercase tracking-wider">标签</span>
        </div>
        {Array.from(new Set(notes.flatMap(n => n.tags))).slice(0, 6).map(tag => (
          <button
            key={tag}
            onClick={() => setSearchQuery(tag)}
            className="w-full flex items-center gap-2 px-2 py-1 rounded-md text-xs text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300 transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-violet-500/60 shrink-0" />
            {tag}
          </button>
        ))}
      </div>

      {/* Divider */}
      <div className="border-t border-zinc-800 mx-3 mb-2" />

      {/* Note list */}
      <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-0.5">
        {filteredNotes.length === 0 && (
          <div className="text-center text-zinc-600 text-sm py-8">
            {searchQuery ? '没有找到相关笔记' : '这里还没有笔记'}
          </div>
        )}

        {/* Pinned first */}
        {filteredNotes
          .slice()
          .sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || b.updatedAt - a.updatedAt)
          .map(note => (
            <div
              key={note.id}
              onMouseEnter={() => setHoveredNote(note.id)}
              onMouseLeave={() => setHoveredNote(null)}
              onClick={() => setActiveNoteId(note.id)}
              className={`group relative px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                activeNoteId === note.id
                  ? 'bg-violet-600/20 border border-violet-500/30'
                  : 'hover:bg-zinc-800 border border-transparent'
              }`}
            >
              <div className="flex items-start gap-1.5 mb-1">
                {note.isPinned && <Pin size={11} className="text-violet-400 mt-0.5 shrink-0" />}
                <p className={`text-sm font-medium leading-snug flex-1 truncate ${
                  activeNoteId === note.id ? 'text-zinc-100' : 'text-zinc-300'
                }`}>
                  {note.title || '无标题笔记'}
                </p>
                {hoveredNote === note.id && (
                  <button
                    onClick={e => { e.stopPropagation(); deleteNote(note.id) }}
                    className="p-0.5 rounded text-zinc-600 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
              <p className="text-xs text-zinc-600 truncate leading-relaxed">
                {stripHtml(note.content) || '空笔记'}
              </p>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-xs text-zinc-700">{timeAgo(note.updatedAt)}</span>
                {note.tags.length > 0 && (
                  <span className="text-xs text-violet-500/70">{note.tags[0]}</span>
                )}
              </div>
            </div>
          ))}
      </div>

      {/* Footer: note count */}
      <div className="px-4 py-2.5 border-t border-zinc-800">
        <p className="text-xs text-zinc-600">{filteredNotes.length} 篇笔记</p>
      </div>
    </aside>
  )
}
