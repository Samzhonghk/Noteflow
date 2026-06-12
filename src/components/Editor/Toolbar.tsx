import { Editor } from '@tiptap/react'
import {
  Bold, Italic, Underline, Highlighter,
  Heading1, Heading2, Heading3,
  Code, Quote, List, ListOrdered, CheckSquare,
  Link, Minus,
} from 'lucide-react'

interface Props {
  editor: Editor
}

interface ToolBtn {
  icon: React.ReactNode
  title: string
  action: () => void
  isActive?: boolean
}

export default function Toolbar({ editor }: Props) {
  const tools: (ToolBtn | 'sep')[] = [
    {
      icon: <Bold size={14} />, title: '粗体 (Ctrl+B)',
      action: () => editor.chain().focus().toggleBold().run(),
      isActive: editor.isActive('bold'),
    },
    {
      icon: <Italic size={14} />, title: '斜体 (Ctrl+I)',
      action: () => editor.chain().focus().toggleItalic().run(),
      isActive: editor.isActive('italic'),
    },
    {
      icon: <Underline size={14} />, title: '下划线 (Ctrl+U)',
      action: () => editor.chain().focus().toggleUnderline?.().run(),
      isActive: editor.isActive('underline'),
    },
    {
      icon: <Highlighter size={14} />, title: '高亮',
      action: () => editor.chain().focus().toggleHighlight().run(),
      isActive: editor.isActive('highlight'),
    },
    'sep',
    {
      icon: <Heading1 size={14} />, title: '标题 1',
      action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
      isActive: editor.isActive('heading', { level: 1 }),
    },
    {
      icon: <Heading2 size={14} />, title: '标题 2',
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      isActive: editor.isActive('heading', { level: 2 }),
    },
    {
      icon: <Heading3 size={14} />, title: '标题 3',
      action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
      isActive: editor.isActive('heading', { level: 3 }),
    },
    'sep',
    {
      icon: <List size={14} />, title: '无序列表',
      action: () => editor.chain().focus().toggleBulletList().run(),
      isActive: editor.isActive('bulletList'),
    },
    {
      icon: <ListOrdered size={14} />, title: '有序列表',
      action: () => editor.chain().focus().toggleOrderedList().run(),
      isActive: editor.isActive('orderedList'),
    },
    {
      icon: <CheckSquare size={14} />, title: '任务列表',
      action: () => editor.chain().focus().toggleTaskList().run(),
      isActive: editor.isActive('taskList'),
    },
    'sep',
    {
      icon: <Code size={14} />, title: '代码块',
      action: () => editor.chain().focus().toggleCodeBlock().run(),
      isActive: editor.isActive('codeBlock'),
    },
    {
      icon: <Quote size={14} />, title: '引用',
      action: () => editor.chain().focus().toggleBlockquote().run(),
      isActive: editor.isActive('blockquote'),
    },
    {
      icon: <Link size={14} />, title: '插入链接',
      action: () => {
        const url = window.prompt('输入链接地址')
        if (url) editor.chain().focus().setLink({ href: url }).run()
      },
      isActive: editor.isActive('link'),
    },
    {
      icon: <Minus size={14} />, title: '分割线',
      action: () => editor.chain().focus().setHorizontalRule().run(),
    },
  ]

  return (
    <div className="flex items-center gap-0.5 px-4 py-2 border-b border-zinc-800 bg-zinc-900/80 backdrop-blur-sm flex-wrap">
      {tools.map((tool, i) => {
        if (tool === 'sep') {
          return <div key={`sep-${i}`} className="w-px h-4 bg-zinc-700 mx-1" />
        }
        return (
          <button
            key={tool.title}
            onClick={tool.action}
            title={tool.title}
            className={`p-1.5 rounded transition-colors ${
              tool.isActive
                ? 'bg-violet-600/30 text-violet-300'
                : 'text-zinc-500 hover:bg-zinc-800 hover:text-zinc-200'
            }`}
          >
            {tool.icon}
          </button>
        )
      })}
    </div>
  )
}
