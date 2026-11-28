'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, MessageSquareText, Send, X } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/lib/client-api';
import type { ChatMessage } from '@/lib/types';
import { cn } from '@/lib/utils';
import { usePlatformStore } from '@/store/platform-store';

const SUGGESTIONS = [
  'How do I start an emergency fund?',
  'Give me a focus routine for deep work',
  'How should I back up my photos?',
];

export function AssistantWidget() {
  const open = usePlatformStore((s) => s.assistantOpen);
  const setOpen = usePlatformStore((s) => s.setAssistantOpen);
  const cookieBannerOpen = usePlatformStore((s) => s.cookieBannerOpen);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || loading) return;
    const history = [...messages, { role: 'user' as const, content }];
    setMessages(history);
    setDraft('');
    setLoading(true);
    try {
      const data = await api<{ reply: string }>('/api/ai/assistant', {
        method: 'POST',
        json: { messages: history },
      });
      setMessages([...history, { role: 'assistant', content: data.reply }]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'The assistant is unavailable right now.');
      // Remove the unanswered user message so it can be retried cleanly.
      setMessages(messages);
    } finally {
      setLoading(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(draft);
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open the LifeOS assistant"
          className={cn(
            'fixed bottom-5 right-5 z-40 grid h-12 w-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
            // Lift the launcher above the (full-width) cookie banner on small screens.
            cookieBannerOpen && 'max-sm:bottom-56',
          )}
        >
          <MessageSquareText className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      {open && (
        <div
          role="dialog"
          aria-label="LifeOS assistant"
          className="fixed bottom-5 right-5 z-40 flex h-[min(560px,78vh)] w-[min(92vw,380px)] flex-col overflow-hidden rounded-2xl border bg-card shadow-xl"
        >
          <div className="flex items-center gap-3 border-b p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-emerald-600 to-teal-500 text-white">
              <Bot className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">LifeOS Assistant</p>
              <p className="truncate text-xs text-muted-foreground">
                Practical answers — double-check important advice
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <div
            ref={listRef}
            className="scrollbar-slim min-h-0 flex-1 space-y-3 overflow-y-auto p-4"
            aria-live="polite"
          >
            {messages.length === 0 && (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Hi. Ask me anything practical — saving money, fixing things around the house,
                  focus routines, backups. I keep it short and actionable.
                </p>
                <div className="flex flex-col gap-2">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => send(suggestion)}
                      className="rounded-lg border bg-background px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={cn(
                  'max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed',
                  message.role === 'user'
                    ? 'ml-auto rounded-br-md bg-primary text-primary-foreground'
                    : 'rounded-bl-md bg-muted'
                )}
              >
                {message.content}
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-1.5 rounded-2xl rounded-bl-md bg-muted px-3.5 py-3 w-fit">
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:120ms]" />
                <span className="h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:240ms]" />
              </div>
            )}
          </div>

          <form onSubmit={submit} className="flex gap-2 border-t p-3">
            <label htmlFor="assistant-input" className="sr-only">
              Message the assistant
            </label>
            <Input
              id="assistant-input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask something practical..."
              maxLength={2000}
            />
            <Button type="submit" size="icon" aria-label="Send message" disabled={loading || !draft.trim()}>
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        </div>
      )}
    </>
  );
}
