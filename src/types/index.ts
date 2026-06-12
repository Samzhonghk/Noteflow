export interface Note {
  id: string
  title: string
  content: string
  folderId: string | null
  tags: string[]
  createdAt: number
  updatedAt: number
  isPinned: boolean
}

export interface Folder {
  id: string
  name: string
  icon: string
  color: string
  parentId: string | null
  createdAt: number
}

export interface AppState {
  notes: Note[]
  folders: Folder[]
  activeNoteId: string | null
  activeFolderId: string | null
  searchQuery: string
  sidebarWidth: number
  aiPanelOpen: boolean
}
