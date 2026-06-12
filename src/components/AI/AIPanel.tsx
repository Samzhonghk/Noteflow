import { useState, useRef, useEffect } from 'react'
import { Send, X, Sparkles, Loader2, Bot, User } from 'lucide-react'
import Anthropic from '@anthropic-ai/sdk'
import type { Store } from '../../store/useStore'

interface Message {
  role: 'user' | 'assistant'
  content: string
}

interface Props {
  store: Store
}

const QUICK_ACTIONS = [
  { label: '📝 总结当前笔记', prompt: '请用简洁的要点总结这篇笔记的核心内容。' },
  { label: '💡 提炼关键信息', prompt: '从这篇笔记中提炼出最重要的 3-5 个知识点。' },
  { label: '✍️ 改进写作', prompt: '帮我改进这篇笔记的表达，使其更清晰、流畅。' },
  { label: '❓ 生成问答', prompt: '根据这篇笔记内容，生成 3 个有深度的问题并回答。' },
]

function stripHtml(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

export default function AIPanel({ store }: Props) {
  const { activeNote, setAiPanelOpen } = store
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('noteflow_api_key') ?? '')
  const [showKeyInput, setShowKeyInput] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const noteContext = activeNote
    ? `当前笔记标题：${activeNote.title}\n\n内容：\n${stripHtml(activeNote.content)}`
    : '当前没有打开的笔记。'

  const send = async (userMessage: string) => {
    if (!userMessage.trim() || loading) return
    if (!apiKey) { setShowKeyInput(true); return }

    const newMessages: Message[] = [...messages, { role: 'user', content: userMessage }]
    setMessages(newMessages)
    setInput('')
    setLoading(true)

    try {
      const client = new Anthropic({
        apiKey,
        dangerouslyAllowBrowser: true,
      })

      const assistantMsg: Message = { role: 'assistant', content: '' }
      setMessages(prev => [...prev, assistantMsg])

      const stream = await client.messages.stream({
        model: 'claude-sonnet-4-6',
        max_tokens: 1024,
        system: `你是 NoteFlow 内置的 AI 笔记助手，帮助用户理解、整理和提升他们的笔记内容。\n\n${noteContext}`,
        messages: newMessages.map(m => ({ role: m.role, content: m.content })),
      })

      for await (const chunk of stream) {
        if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
          setMessages(prev => {
            const updated = [...prev]
            updated[updated.length - 1] = {
              ...updated[updated.length - 1],
              content: updated[updated.length - 1].content + chunk.delta.text,
            }
            return updated
          })
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '请求失败'
      setMessages(prev => [...prev, { role: 'assistant', content: `❌ 错误：${msg}` }])
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  const saveApiKey = (key: string) => {
    localStorage.setItem('noteflow_api_key', key)
    setApiKey(key)
    setShowKeyInput(false)
  }

  return (
    <div className="flex flex-col h-full bg-zinc-900 border-l border-zinc-800" style={{ width: 320 }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <div className="flex items-center gap-2">
          <Sparkles size={15} className="text-violet-400" />
          <span className="text-sm font-semibold text-zinc-200">AI 助手</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowKeyInput(v => !v)}
            className="text-xs text-zinc-600 hover:text-zinc-400 transition-colors"
            title="设置 API Key"
          >
            🔑
          </button>
          <button
            onClick={() => setAiPanelOpen(false)}
            className="p-1 rounded text-zinc-600 hover:text-zinc-300 transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* API Key input */}
      {showKeyInput && (
        <div className="px-4 py-3 border-b border-zinc-800 bg-zinc-800/50">
          <p className="text-xs text-zinc-500 mb-2">输入 Anthropic API Key</p>
          <div className="flex gap-2">
            <input
              type="password"
              defaultValue={apiKey}
              placeholder="sk-ant-..."
              className="flex-1 text-xs bg-zinc-700 text-zinc-200 rounded-lg px-3 py-2 outline-none border border-zinc-600 focus:border-violet-500"
              onKeyDown={e => { if (e.key === 'Enter') saveApiKey((e.target as HTMLInputElement).value) }}
            />
            <button
              onClick={e => {
                const input = (e.currentTarget.previousElementSibling as HTMLInputElement)
                saveApiKey(input.value)
              }}
              className="px-3 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-xs transition-colors"
            >
              保存
            </button>
          </div>
        </div>
      )}

      {/* Context indicator */}
      {activeNote && (
        <div className="px-4 py-2 border-b border-zinc-800 bg-zinc-800/30">
          <p className="text-xs text-zinc-600 truncate">
            📄 当前笔记：<span className="text-zinc-500">{activeNote.title}</span>
          </p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-4">
            <Bot size={28} className="text-zinc-700 mx-auto mb-2" />
            <p className="text-xs text-zinc-600 mb-4">问我任何关于你的笔记的问题</p>
            {/* Quick actions */}
            <div className="space-y-2">
              {QUICK_ACTIONS.map(action => (
                <button
                  key={action.label}
                  onClick={() => send(action.prompt)}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs text-zinc-400 bg-zinc-800 hover:bg-zinc-700 hover:text-zinc-200 transition-colors"
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} className={`flex gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
              msg.role === 'user' ? 'bg-violet-600' : 'bg-zinc-700'
            }`}>
              {msg.role === 'user'
                ? <User size={12} className="text-white" />
                : <Sparkles size={12} className="text-violet-300" />
              }
            </div>
            <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed ${
              msg.role === 'user'
                ? 'bg-violet-600/20 text-violet-100'
                : 'bg-zinc-800 text-zinc-200'
            }`}>
              {msg.content || (loading && i === messages.length - 1 && (
                <Loader2 size={14} className="animate-spin text-zinc-500" />
              ))}
            </div>
          </div>
        ))}

        {loading && messages[messages.length - 1]?.role === 'user' && (
          <div className="flex gap-2.5">
            <div className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center shrink-0">
              <Sparkles size={12} className="text-violet-300" />
            </div>
            <div className="bg-zinc-800 rounded-xl px-3 py-2">
              <Loader2 size={14} className="animate-spin text-zinc-500" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Clear + Input */}
      <div className="px-4 pb-4 pt-2 border-t border-zinc-800">
        {messages.length > 0 && (
          <button
            onClick={() => setMessages([])}
            className="text-xs text-zinc-700 hover:text-zinc-500 mb-2 transition-colors"
          >
            清空对话
          </button>
        )}
        <div className="flex items-end gap-2 bg-zinc-800 rounded-xl px-3 py-2 border border-zinc-700 focus-within:border-violet-500/60 transition-colors">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="问我任何问题... (Enter 发送)"
            rows={1}
            className="flex-1 bg-transparent text-sm text-zinc-200 placeholder-zinc-600 outline-none resize-none max-h-32 leading-relaxed"
            style={{ minHeight: '1.5rem' }}
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || loading}
            className="p-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-30 disabled:cursor-not-allowed text-white transition-colors shrink-0"
          >
            <Send size={14} />
          </button>
        </div>
        <p className="text-xs text-zinc-700 mt-1.5 text-center">Shift+Enter 换行</p>
      </div>
    </div>
  )
}
