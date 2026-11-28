import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getSessionUser } from '@/lib/auth-server';
import type { ToolConfigSummary } from '@/lib/types';

const TOOL_SLUG_REGEX = /^[a-z0-9-]+$/;
const MAX_CONFIGS_PER_USER = 50;

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  }

  try {
    const configs = await db.toolConfig.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
    });

    const items: ToolConfigSummary[] = configs.map((c) => ({
      id: c.id,
      toolSlug: c.toolSlug,
      name: c.name,
      config: c.config,
      updatedAt: c.updatedAt.toISOString(),
    }));
    return NextResponse.json({ items });
  } catch (error) {
    console.error('[tool-configs] list failed:', error);
    return NextResponse.json({ error: 'Could not load your scenarios.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  }

  try {
    let body: { toolSlug?: unknown; name?: unknown; config?: unknown };
    try {
      body = await req.json();
    } catch {
      return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
    }

    const toolSlug = typeof body.toolSlug === 'string' ? body.toolSlug.trim() : '';
    if (!TOOL_SLUG_REGEX.test(toolSlug)) {
      return NextResponse.json(
        { error: 'Tool slug may only contain lowercase letters, digits and dashes.' },
        { status: 400 },
      );
    }

    const name = typeof body.name === 'string' ? body.name.trim() : '';
    if (name.length < 1 || name.length > 60) {
      return NextResponse.json({ error: 'Name must be between 1 and 60 characters.' }, { status: 400 });
    }

    const config = typeof body.config === 'string' ? body.config : '';
    if (config.length > 8000) {
      return NextResponse.json({ error: 'Config must be at most 8000 characters.' }, { status: 400 });
    }
    try {
      JSON.parse(config);
    } catch {
      return NextResponse.json({ error: 'Config must be valid JSON.' }, { status: 400 });
    }

    const count = await db.toolConfig.count({ where: { userId: user.id } });
    if (count >= MAX_CONFIGS_PER_USER) {
      return NextResponse.json(
        { error: 'Scenario limit reached (50). Delete one first.' },
        { status: 400 },
      );
    }

    const created = await db.toolConfig.create({
      data: { userId: user.id, toolSlug, name, config },
    });

    const item: ToolConfigSummary = {
      id: created.id,
      toolSlug: created.toolSlug,
      name: created.name,
      config: created.config,
      updatedAt: created.updatedAt.toISOString(),
    };
    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    console.error('[tool-configs] create failed:', error);
    return NextResponse.json({ error: 'Could not save this scenario.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in to continue.' }, { status: 401 });
  }

  try {
    const id = new URL(req.url).searchParams.get('id')?.trim() ?? '';
    if (!id) {
      return NextResponse.json({ error: 'A scenario id is required.' }, { status: 400 });
    }

    const existing = await db.toolConfig.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: 'Scenario not found.' }, { status: 404 });
    }

    await db.toolConfig.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[tool-configs] delete failed:', error);
    return NextResponse.json({ error: 'Could not delete this scenario.' }, { status: 500 });
  }
}
