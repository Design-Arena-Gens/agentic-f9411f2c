import { NextRequest } from 'next/server';
import { AgentInputSchema, runAgent } from '@/lib/agent';
import type { AgentContext } from '@/lib/types';

export async function POST(req: NextRequest) {
  try {
    const json = await req.json();
    const parsed = AgentInputSchema.parse(json);
    const result = runAgent(parsed.message, parsed.context as unknown as AgentContext);
    return new Response(JSON.stringify(result), { status: 200, headers: { 'Content-Type': 'application/json' } });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || 'Invalid request' }), { status: 400 });
  }
}
