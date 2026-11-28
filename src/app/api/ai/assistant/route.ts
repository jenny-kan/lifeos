import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';
import type { ChatMessage } from '@/lib/types';

const WINDOW_MS = 5 * 60 * 1000;
const LIMIT = 15;
const hits = new Map<string, number[]>();

function rateLimited(key: string): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return true;
  }
  recent.push(now);
  hits.set(key, recent);
  return false;
}

const SYSTEM_PROMPT = [
  'You are the LifeOS Assistant, a friendly productivity coach built into the LifeOS web app.',
  'LifeOS offers: (1) a Guides library with the categories Home & Repair, Money & Finance, Technology, Career & Productivity, Health & Wellness, Kitchen & Cooking, Travel and Family;',
  '(2) interactive tools: Password Generator, Savings Goal Planner, Loan Calculator, Compound Growth Projector, Pomodoro Focus Timer, Unit Converter, Subscription Audit and Time Zone Planner;',
  '(3) a community tips board where members share practical life hacks.',
  'Answer concisely (under 160 words) with concrete, actionable steps in plain language.',
  'When relevant, point the user to the matching Guide category or tool by name.',
  'For medical, legal or high-stakes financial decisions, recommend consulting a qualified professional.',
  'Never claim to be human, never invent LifeOS features that are not listed here, and keep a warm, encouraging, no-nonsense tone.',
].join(' ');

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: 'You are sending messages a little too fast. Please wait a moment and try again.' },
      { status: 429 },
    );
  }

  let body: { messages?: ChatMessage[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const messages = Array.isArray(body.messages)
    ? body.messages.filter(
        (m) =>
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string' &&
          m.content.trim().length > 0,
      )
    : [];

  if (messages.length === 0) {
    return NextResponse.json({ error: 'A message is required.' }, { status: 400 });
  }

  const history = messages.slice(-20).map((m) => ({
    role: m.role,
    content: m.content.slice(0, 2000),
  }));

  try {
    const zai = await ZAI.create();
    const completion = await zai.chat.completions.create({
      messages: [{ role: 'assistant', content: SYSTEM_PROMPT }, ...history],
      thinking: { type: 'disabled' },
    });
    const reply = completion.choices[0]?.message?.content?.trim();
    if (!reply) {
      return NextResponse.json(
        { error: 'The assistant could not answer. Please try rephrasing your question.' },
        { status: 503 },
      );
    }
    return NextResponse.json({ reply });
  } catch (error) {
    console.error('[assistant] completion failed:', error);
    return NextResponse.json(
      { error: 'The assistant is unavailable right now. Please try again shortly.' },
      { status: 503 },
    );
  }
}
