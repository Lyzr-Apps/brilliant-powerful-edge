import { useState, useRef, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { cn } from '@/lib/utils'
import { callAIAgent } from '@/utils/aiAgent'
import type { NormalizedAgentResponse } from '@/utils/aiAgent'
import {
  Search,
  Send,
  Loader2,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
  BookOpen,
  FileText
} from 'lucide-react'

// REAL Agent ID from workflow.json
const AGENT_ID = "697b4b36c03792e039e5d114"

// TypeScript interfaces from ACTUAL test response
interface KnowledgeSearchResult {
  answer: string
  sources: any[]
  confidence: number
  has_answer: boolean
  context_maintained: boolean
}

interface AgentResponse extends NormalizedAgentResponse {
  result: KnowledgeSearchResult
}

interface Message {
  id: string
  role: 'user' | 'agent'
  content: string
  response?: AgentResponse
  timestamp: Date
}

// Citation Card Component
function CitationCard({ source, index }: { source: any; index: number }) {
  const [expanded, setExpanded] = useState(false)

  // Handle various source formats
  const hasDetails = source && typeof source === 'object'
  const displayText = hasDetails
    ? (source.text || source.excerpt || source.content || JSON.stringify(source))
    : String(source || 'No content available')

  return (
    <Card className="bg-gray-800/50 border-gray-700">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2 flex-1">
            <FileText className="h-4 w-4 text-teal-400 mt-0.5 flex-shrink-0" />
            <div className="flex-1 min-w-0">
              <CardTitle className="text-sm text-gray-200">
                {hasDetails ? (source.document_name || source.title || `Source ${index + 1}`) : `Source ${index + 1}`}
              </CardTitle>
              {hasDetails && source.page && (
                <p className="text-xs text-gray-400 mt-1">Page {source.page}</p>
              )}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="h-6 w-6 p-0 text-gray-400 hover:text-teal-400"
          >
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="pt-0">
          <Separator className="mb-3 bg-gray-700" />
          <p className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap">
            {displayText}
          </p>
        </CardContent>
      )}
    </Card>
  )
}

// Message Bubble Component
function MessageBubble({ message }: { message: Message }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    if (message.response?.result?.answer) {
      navigator.clipboard.writeText(message.response.result.answer)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  if (message.role === 'user') {
    return (
      <div className="flex justify-end mb-4">
        <div className="max-w-[80%] bg-teal-600 text-white rounded-2xl rounded-tr-sm px-4 py-3">
          <p className="text-sm leading-relaxed">{message.content}</p>
        </div>
      </div>
    )
  }

  // Agent response
  const response = message.response
  if (!response) return null

  const isError = response.status === 'error' || !response.result?.has_answer

  return (
    <div className="flex justify-start mb-6">
      <div className="max-w-[85%] w-full">
        <Card className="bg-gray-800/80 border-gray-700">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-teal-400" />
                <CardTitle className="text-sm text-gray-200">Knowledge Search Agent</CardTitle>
              </div>
              <div className="flex items-center gap-2">
                {response.result?.confidence > 0 && (
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-xs",
                      response.result.confidence >= 0.7
                        ? "border-green-600 text-green-400"
                        : "border-yellow-600 text-yellow-400"
                    )}
                  >
                    {Math.round(response.result.confidence * 100)}% confident
                  </Badge>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopy}
                  className="h-7 w-7 p-0 text-gray-400 hover:text-teal-400"
                  disabled={!response.result?.answer}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className={cn(
              "text-sm leading-relaxed whitespace-pre-wrap",
              isError ? "text-gray-400 italic" : "text-gray-100"
            )}>
              {response.result?.answer || response.message || 'No answer available'}
            </div>

            {response.result?.sources && response.result.sources.length > 0 && (
              <div className="space-y-2">
                <Separator className="bg-gray-700" />
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                  Sources ({response.result.sources.length})
                </h4>
                <div className="space-y-2">
                  {response.result.sources.map((source, idx) => (
                    <CitationCard key={idx} source={source} index={idx} />
                  ))}
                </div>
              </div>
            )}

            {response.metadata?.timestamp && (
              <p className="text-xs text-gray-500 pt-2">
                {new Date(response.metadata.timestamp).toLocaleString()}
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// Empty State Component
function EmptyState() {
  const examples = [
    "What are the key features mentioned in the documentation?",
    "Explain the implementation details",
    "What are the best practices discussed?",
    "Summarize the main points from the documents"
  ]

  return (
    <div className="flex flex-col items-center justify-center h-full py-12 px-4">
      <div className="text-center max-w-md space-y-6">
        <div className="flex justify-center">
          <div className="h-16 w-16 rounded-full bg-teal-600/20 flex items-center justify-center">
            <Search className="h-8 w-8 text-teal-400" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-white mb-2">Knowledge Search</h2>
          <p className="text-gray-400">
            Ask anything about your documents and get answers with source citations
          </p>
        </div>
        <div className="space-y-2">
          <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">
            Example Questions
          </p>
          <div className="space-y-2">
            {examples.map((example, idx) => (
              <div
                key={idx}
                className="text-sm text-gray-400 bg-gray-800/50 rounded-lg px-3 py-2 text-left border border-gray-700/50"
              >
                {example}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Loading Indicator Component
function TypingIndicator() {
  return (
    <div className="flex justify-start mb-4">
      <div className="bg-gray-800/80 border border-gray-700 rounded-2xl rounded-tl-sm px-4 py-3">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
          <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
          <div className="w-2 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  )
}

// Main Component
export default function Home() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Auto-scroll to bottom when messages update
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight
    }
  }, [messages, loading])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const trimmedInput = input.trim()
    if (!trimmedInput || loading) return

    // Add user message
    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: trimmedInput,
      timestamp: new Date()
    }
    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      // Call AI agent using the utility
      const result = await callAIAgent(trimmedInput, AGENT_ID)

      // Create agent message
      const agentMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: '',
        response: result.response as AgentResponse,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, agentMessage])
    } catch (error) {
      // Error handling - create error response
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'agent',
        content: '',
        response: {
          status: 'error',
          result: {
            answer: 'Sorry, there was an error processing your request. Please try again.',
            sources: [],
            confidence: 0,
            has_answer: false,
            context_maintained: true
          },
          message: 'Error occurred'
        } as AgentResponse,
        timestamp: new Date()
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setLoading(false)
      inputRef.current?.focus()
    }
  }

  return (
    <div className="min-h-screen bg-[#1a1a2e] flex flex-col">
      {/* Header */}
      <header className="bg-gray-900/50 border-b border-gray-800 px-6 py-4 flex-shrink-0">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-teal-600 flex items-center justify-center">
            <Search className="h-5 w-5 text-white" />
          </div>
          <h1 className="text-xl font-bold text-white">Knowledge Search</h1>
        </div>
      </header>

      {/* Chat Area */}
      <div className="flex-1 overflow-hidden flex flex-col max-w-4xl w-full mx-auto">
        <ScrollArea className="flex-1 px-6">
          <div ref={scrollRef} className="py-6 min-h-full">
            {messages.length === 0 ? (
              <EmptyState />
            ) : (
              <>
                {messages.map(message => (
                  <MessageBubble key={message.id} message={message} />
                ))}
                {loading && <TypingIndicator />}
              </>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="border-t border-gray-800 bg-gray-900/50 px-6 py-4 flex-shrink-0">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
              <Input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask anything about your documents..."
                disabled={loading}
                className="pl-10 bg-gray-800 border-gray-700 text-white placeholder:text-gray-500 focus-visible:ring-teal-500 focus-visible:border-teal-500"
              />
            </div>
            <Button
              type="submit"
              disabled={loading || !input.trim()}
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
