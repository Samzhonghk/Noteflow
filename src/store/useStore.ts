import { useState, useCallback } from 'react'
import type { Note, Folder, AppState } from '../types'

const generateId = () => Math.random().toString(36).slice(2) + Date.now().toString(36)

const STORAGE_KEY = 'noteflow_data'

function loadFromStorage(): Pick<AppState, 'notes' | 'folders'> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw)
  } catch {}
  return { notes: [], folders: [] }
}

function saveToStorage(notes: Note[], folders: Folder[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ notes, folders }))
}

const initial = loadFromStorage()

const defaultFolders: Folder[] = initial.folders.length > 0 ? initial.folders : [
  { id: 'inbox', name: '收件箱', icon: '📥', color: '#8b5cf6', parentId: null, createdAt: Date.now() },
  { id: 'work', name: '工作', icon: '💼', color: '#3b82f6', parentId: null, createdAt: Date.now() },
  { id: 'personal', name: '个人', icon: '🌿', color: '#10b981', parentId: null, createdAt: Date.now() },
]

const defaultNotes: Note[] = initial.notes.length > 0 ? initial.notes : [
  {
    id: 'welcome',
    title: '欢迎使用 NoteFlow ✨',
    content: '<h1>欢迎使用 NoteFlow</h1><p>这是一款强大、美观的笔记应用。</p><h2>功能特性</h2><ul><li><p>支持富文本编辑</p></li><li><p>文件夹分类管理</p></li><li><p>AI 智能助手</p></li><li><p>实时自动保存</p></li></ul><p>开始记录你的第一篇笔记吧！</p>',
    folderId: 'inbox',
    tags: ['入门'],
    createdAt: Date.now(),
    updatedAt: Date.now(),
    isPinned: true,
  },
]

export function useStore() {
  const [notes, setNotes] = useState<Note[]>(defaultNotes)
  const [folders, setFolders] = useState<Folder[]>(defaultFolders)
  const [activeNoteId, setActiveNoteId] = useState<string | null>('welcome')
  const [activeFolderId, setActiveFolderId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [aiPanelOpen, setAiPanelOpen] = useState(false)

  const persistNotes = useCallback((updated: Note[]) => {
    setNotes(updated)
    saveToStorage(updated, folders)
  }, [folders])

  const persistFolders = useCallback((updated: Folder[]) => {
    setFolders(updated)
    saveToStorage(notes, updated)
  }, [notes])

  const createNote = useCallback((folderId?: string | null) => {
    const note: Note = {
      id: generateId(),
      title: '无标题笔记',
      content: '',
      folderId: folderId ?? activeFolderId,
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isPinned: false,
    }
    const updated = [note, ...notes]
    persistNotes(updated)
    setActiveNoteId(note.id)
    return note
  }, [notes, activeFolderId, persistNotes])

  const updateNote = useCallback((id: string, patch: Partial<Note>) => {
    const updated = notes.map(n =>
      n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n
    )
    persistNotes(updated)
  }, [notes, persistNotes])

  const deleteNote = useCallback((id: string) => {
    const updated = notes.filter(n => n.id !== id)
    persistNotes(updated)
    if (activeNoteId === id) {
      setActiveNoteId(updated[0]?.id ?? null)
    }
  }, [notes, activeNoteId, persistNotes])

  const createFolder = useCallback((name: string, parentId?: string | null) => {
    const folder: Folder = {
      id: generateId(),
      name,
      icon: '📁',
      color: '#6b7280',
      parentId: parentId ?? null,
      createdAt: Date.now(),
    }
    persistFolders([...folders, folder])
    return folder
  }, [folders, persistFolders])

  const deleteFolder = useCallback((id: string) => {
    persistFolders(folders.filter(f => f.id !== id))
    persistNotes(notes.map(n => n.folderId === id ? { ...n, folderId: null } : n))
  }, [folders, notes, persistFolders, persistNotes])

  const activeNote = notes.find(n => n.id === activeNoteId) ?? null

  const filteredNotes = notes.filter(n => {
    const matchesFolder = activeFolderId ? n.folderId === activeFolderId : true
    const q = searchQuery.toLowerCase()
    const matchesSearch = q
      ? n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
      : true
    return matchesFolder && matchesSearch
  })

  return {
    notes,
    folders,
    activeNote,
    activeNoteId,
    activeFolderId,
    filteredNotes,
    searchQuery,
    aiPanelOpen,
    setActiveNoteId,
    setActiveFolderId,
    setSearchQuery,
    setAiPanelOpen,
    createNote,
    updateNote,
    deleteNote,
    createFolder,
    deleteFolder,
  }
}

export type Store = ReturnType<typeof useStore>
