/**
 * Gas Deck AI agent.
 *
 * - With EXPO_PUBLIC_API_URL set: POSTs the conversation to OUR server
 *   (`/support/chat`), which calls the AI model provider.
 * - Without it (today): scripted, keyword-matched replies.
 * Never ship a model API key in the app bundle — anything in the bundle is
 * extractable. Keep the signature so the chat screen doesn't change.
 */
import { ENV } from '@/config/env';
import { SUPPORT } from '@/config/support';

import { api } from './http';

export type ChatRole = 'user' | 'agent';

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
};

export const MAX_MESSAGE_LENGTH = 500;

export const AGENT_GREETING =
  'Hi! I’m the Gas Deck AI agent. I can help with refills, delivery times, payments and gas safety. What do you need?';

export const QUICK_REPLIES = ['Track my order', 'Delivery time', 'Payment options', 'Gas safety', 'Talk to a person'] as const;

type Rule = { match: RegExp; reply: string };

const RULES: Rule[] = [
  {
    // Safety first: a possible leak always wins over every other topic.
    match: /\b(leak|smell|gas smell|hiss|fire|burn)/i,
    reply:
      'If you smell gas: turn off the cylinder valve, open doors and windows, don’t touch light switches or use flames, and leave the area. Once you’re safe, call our care line on ' +
      `${SUPPORT.phoneDisplay} or your local emergency number.`,
  },
  {
    match: /\b(person|human|agent|call|phone|speak|talk)/i,
    reply: `You can reach our customer care team on ${SUPPORT.phoneDisplay} (${SUPPORT.hours}) or email ${SUPPORT.email}. Both are on the Help page too.`,
  },
  {
    match: /\b(track|where|status|order)/i,
    reply: 'You can follow your refill in the Orders tab. Open the order to see your merchant, the delivery estimate and the total.',
  },
  {
    match: /\b(deliver|delivery|time|how long|eta|arrive)/i,
    reply: 'Most refills arrive in about 5–10 minutes once a nearby verified merchant accepts your order.',
  },
  {
    match: /\b(pay|payment|card|transfer|ussd|cash|refund|charged)/i,
    reply:
      'You can pay on delivery (cash or transfer to the merchant) or pay online by card, bank transfer, USSD or mobile money. If a payment status is unclear, don’t pay again — use “Check payment status” on the payment screen.',
  },
  {
    match: /\b(price|cost|how much|kg|naira|₦)/i,
    reply: 'Prices are set per kg by each merchant. On the dashboard, type a price or a weight and tap Submit to see the estimate, delivery fee and total.',
  },
  {
    match: /\b(safety|safe|cylinder|store)/i,
    reply:
      'Keep your cylinder upright, outdoors or in a well-ventilated spot, away from heat. Check the hose for cracks and close the valve when you’re not cooking.',
  },
  { match: /\b(hi|hello|hey|good (morning|afternoon|evening))\b/i, reply: 'Hello! How can I help with your gas today?' },
  { match: /\b(thank|thanks)/i, reply: 'You’re welcome! Anything else I can help with?' },
];

const FALLBACK =
  'I’m not sure about that yet. Try asking about refills, delivery, payments or gas safety, or tap “Talk to a person” to reach customer care.';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Returns the agent's reply to the latest user message in `history`. */
export async function sendAssistantMessage(history: readonly ChatMessage[]): Promise<string> {
  if (!ENV.useMocks) {
    // Live: our server holds the AI key and applies Gas Deck's support prompt.
    // Only the recent turns are sent to keep requests small.
    const { reply } = await api<{ reply: string }>('/support/chat', {
      method: 'POST',
      body: { messages: history.slice(-20).map(({ role, text }) => ({ role, text })) },
    });
    return reply;
  }
  const latest = [...history].reverse().find((m) => m.role === 'user');
  await wait(700 + Math.random() * 600);
  if (!latest) return AGENT_GREETING;
  return RULES.find((r) => r.match.test(latest.text))?.reply ?? FALLBACK;
}
