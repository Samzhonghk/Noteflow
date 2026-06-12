import { Sparkles, PanelLeftClose, PanelLeft } from 'lucide-react'
import { useStore } from './store/useStore'
import Sidebar from './components/Sidebar/Sidebar'
import EditorPane from './components/Editor/Editor'
import AIPanel from './components/AI/AIPanel'

export default function App() {
  const store = useStore()
  const { aiPanelOpen, setAiPanelOpen } = store

  return (
    <div className="flex h-screen w-full overflow-hidden bg-zinc-950">
      {/* Sidebar */}
      <Sidebar store={store} />

      {/* Main editor area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top header bar */}
        <header className="flex items-center justify-between px-6 py-2.5 border-b border-zinc-800 bg-zinc-900/60 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-600">
              {store.activeNote
                ? new Date(store.activeNote.updatedAt).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                : 'NoteFlow'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setAiPanelOpen(!aiPanelOpen)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                aiPanelOpen
                  ? 'bg-violet-600 text-white'
                  : 'bg-zinc-800 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200'
              }`}
            >
              <Sparkles size={13} />
              AI 助手
            </button>
          </div>
        </header>

        {/* Editor */}
        <div className="flex-1 flex overflow-hidden">
          <EditorPane store={store} />
          {aiPanelOpen && <AIPanel store={store} />}
        </div>
      </div>
    </div>
  )
}
