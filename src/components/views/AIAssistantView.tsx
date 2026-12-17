import React, { useEffect, useRef, useState } from 'react';
import { Bot, Paperclip, Send, Sparkles, Trash2, X } from 'lucide-react';
import { api } from '../../lib/api.ts';
import type { ChatMessage, DocumentItem, User } from '../../types.ts';
import { Badge, MarkdownRenderer, SkeletonBlock } from '../ui/Primitives.tsx';

const SUGGESTED_PROMPTS = [
  'Analyze my top skill gaps and suggest a 4-week learning plan',
  'Which internships and placements fit my current readiness best?',
  'How can I make my digital portfolio stand out for interviews?',
  'Summarize my career strengths and recommended job roles',
];

export function AIAssistantView({
  user,
  onToast,
}: {
  user: User;
  onToast: (title: string, tone?: 'success' | 'error' | 'info') => void;
}) {
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadChat = async () => {
    setLoading(true);
    try {
      const [chatRes, docRes] = await Promise.all([
        api.get<{ messages: ChatMessage[] }>('/api/chat'),
        api.get<{ documents: DocumentItem[] }>('/api/documents'),
      ]);
      setMessages(chatRes.messages);
      setDocs(docRes.documents);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChat();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  const sendMessage = async (textToSend?: string) => {
    const content = (textToSend ?? input).trim();
    if (!content || typing) return;

    const optimisticUser: ChatMessage = {
      id: Date.now(),
      role: 'user',
      content,
      attachments: [...attachments],
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUser]);
    if (!textToSend) setInput('');
    const attachedNow = [...attachments];
    setAttachments([]);
    setTyping(true);

    try {
      const res = await api.post<{ reply: ChatMessage }>('/api/chat', {
        message: content,
        attachments: attachedNow,
      });
      setMessages((prev) => [...prev, res.reply]);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Assistant error', 'error');
    } finally {
      setTyping(false);
    }
  };

  const handleClear = async () => {
    await api.delete('/api/chat');
    setMessages([]);
    onToast('Conversation history cleared', 'info');
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        <SkeletonBlock className="h-14" />
        <SkeletonBlock className="h-96" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col h-[calc(100vh-140px)] min-h-[540px]">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[var(--border-subtle)] shrink-0">
        <div className="flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-[10px] flex items-center justify-center text-white"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[16px] font-semibold text-[var(--text-primary)]">AI Career Assistant</h1>
              <Badge tone="indigo">Profile-Aware</Badge>
            </div>
            <p className="text-[12px] text-[var(--text-secondary)]">
              Grounded in your live Skill Assessment, Applications, and Learning Programs
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button
            onClick={handleClear}
            className="px-3 py-1.5 rounded-[8px] border border-[var(--border-subtle)] text-[12px] text-[var(--text-secondary)] hover:text-rose-400 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Chat
          </button>
        )}
      </div>

      {/* Message Stream */}
      <div className="flex-1 overflow-y-auto py-5 space-y-5 pr-1">
        {messages.length === 0 ? (
          <div className="py-12 text-center space-y-5">
            <div className="w-12 h-12 rounded-[14px] bg-indigo-500/12 text-indigo-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-[16px] font-semibold text-[var(--text-primary)]">
                How can I accelerate your career today, {user.name.split(' ')[0]}?
              </h2>
              <p className="text-[13px] text-[var(--text-secondary)] max-w-md mx-auto">
                Ask about closing skill gaps, prioritizing matched internships, or improving portfolio impact.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-2xl mx-auto text-left">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => sendMessage(p)}
                  className="p-3.5 rounded-[12px] border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-indigo-500/45 text-[12.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'assistant' && (
                <div className="w-7 h-7 rounded-[8px] bg-indigo-500/15 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[82%] rounded-[14px] px-4 py-3 ${
                  msg.role === 'user'
                    ? 'bg-indigo-500/15 border border-indigo-500/30 text-[var(--text-primary)]'
                    : 'bg-[var(--bg-card)] border border-[var(--border-subtle)]'
                }`}
              >
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {msg.attachments.map((att) => (
                      <Badge key={att} tone="cyan">
                        <Paperclip className="w-3 h-3" />
                        {att}
                      </Badge>
                    ))}
                  </div>
                )}
                {msg.role === 'user' ? (
                  <p className="text-[13.5px] leading-relaxed">{msg.content}</p>
                ) : (
                  <MarkdownRenderer content={msg.content} />
                )}
              </div>
            </div>
          ))
        )}

        {typing && (
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-[8px] bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <Bot className="w-3.5 h-3.5" />
            </div>
            <div className="px-4 py-3 rounded-[14px] border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:120ms]" />
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:240ms]" />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Quick Prompt Chips when chat already active */}
      {messages.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 shrink-0">
          {SUGGESTED_PROMPTS.slice(0, 3).map((p) => (
            <button
              key={p}
              onClick={() => sendMessage(p)}
              className="px-3 py-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-indigo-500/40 text-[11.5px] text-[var(--text-secondary)] whitespace-nowrap"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Composer */}
      <div className="pt-2 shrink-0 relative">
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {attachments.map((a) => (
              <span
                key={a}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/15 text-indigo-400 text-[11.5px]"
              >
                {a}
                <button onClick={() => setAttachments((prev) => prev.filter((x) => x !== a))}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        {attachMenuOpen && (
          <div className="absolute bottom-16 left-0 w-72 rounded-[12px] border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl p-2 z-20 space-y-1">
            <div className="px-2 py-1 text-[11px] font-semibold text-[var(--text-muted)]">
              Attach Context / Document
            </div>
            <button
              onClick={() => {
                setAttachments((p) => (p.includes('Latest Skill Profile') ? p : [...p, 'Latest Skill Profile']));
                setAttachMenuOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-[8px] text-[12.5px] hover:bg-[var(--bg-secondary)]"
            >
              Latest Skill Assessment Profile
            </button>
            {docs.map((d) => (
              <button
                key={d.id}
                onClick={() => {
                  setAttachments((p) => (p.includes(d.file_name) ? p : [...p, d.file_name]));
                  setAttachMenuOpen(false);
                }}
                className="w-full text-left px-2.5 py-1.5 rounded-[8px] text-[12.5px] hover:bg-[var(--bg-secondary)] truncate"
              >
                {d.title}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2 rounded-[14px] border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-2"
        >
          <button
            type="button"
            onClick={() => setAttachMenuOpen((o) => !o)}
            aria-label="Attach document"
            className="p-2 rounded-[8px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]"
          >
            <Paperclip className="w-4 h-4" />
          </button>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about skill gaps, internships, placements, or portfolio prep..."
            className="flex-1 bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || typing}
            className="px-3.5 py-2 rounded-[10px] text-[12.5px] font-semibold text-white disabled:opacity-40 inline-flex items-center gap-1.5"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #8B5CF6 100%)' }}
          >
            <Send className="w-3.5 h-3.5" />
            Send
          </button>
        </form>
      </div>
    </div>
  );
}
