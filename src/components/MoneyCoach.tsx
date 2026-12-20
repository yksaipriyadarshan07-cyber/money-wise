import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Send, X } from 'lucide-react';
import { formatINR, type SavingsGoal, type Transaction } from '../types/finance';
import type { DashboardMetrics } from '../utils/analytics';

function CoachBotIcon({ size = 34 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="mw-bot-shell" x1="8" y1="10" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1e2d47" />
          <stop offset="100%" stopColor="#090f1b" />
        </linearGradient>
        <linearGradient id="mw-bot-gold" x1="8" y1="8" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fbe391" />
          <stop offset="55%" stopColor="#d4af37" />
          <stop offset="100%" stopColor="#946f14" />
        </linearGradient>
        <linearGradient id="mw-bot-visor" x1="12" y1="18" x2="32" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#071a16" />
          <stop offset="100%" stopColor="#040b14" />
        </linearGradient>
      </defs>

      {/* Antenna stem & glowing emerald tip */}
      <line x1="22" y1="11.5" x2="22" y2="6.5" stroke="url(#mw-bot-gold)" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="22" cy="5.2" r="2.7" fill="#34d399" />

      {/* Side audio ear pods */}
      <rect x="4.2" y="19.5" width="4.2" height="9" rx="2.1" fill="url(#mw-bot-gold)" />
      <rect x="35.6" y="19.5" width="4.2" height="9" rx="2.1" fill="url(#mw-bot-gold)" />

      {/* Rounded robotic head shell */}
      <rect
        x="8"
        y="11.5"
        width="28"
        height="24.5"
        rx="8.5"
        fill="url(#mw-bot-shell)"
        stroke="url(#mw-bot-gold)"
        strokeWidth="2"
      />

      {/* Dark glass visor */}
      <rect x="12" y="17.5" width="20" height="11.5" rx="4.5" fill="url(#mw-bot-visor)" stroke="rgba(52,211,153,0.4)" strokeWidth="1" />

      {/* Glowing emerald LED eyes */}
      <rect x="15.5" y="21" width="4.2" height="4.4" rx="2" fill="#34d399" />
      <rect x="24.3" y="21" width="4.2" height="4.4" rx="2" fill="#34d399" />

      {/* Eye specular highlights */}
      <circle cx="16.9" cy="22.3" r="0.85" fill="#d1fae5" />
      <circle cx="25.7" cy="22.3" r="0.85" fill="#d1fae5" />

      {/* Subtle friendly grin LED line */}
      <path
        d="M18.6 31.8C19.8 32.9 24.2 32.9 25.4 31.8"
        stroke="#fbe391"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

interface MoneyCoachProps {
  transactions: Transaction[];
  goal: SavingsGoal;
  metrics: DashboardMetrics;
}

interface ChatMessage {
  id: string;
  sender: 'coach' | 'user';
  text: string;
}

const QUICK_PROMPTS = [
  "How's my goal?",
  'Where am I overspending?',
  'Can I afford ₹150?',
  'Weekly recap',
  'Tips to save faster',
  "What's my streak?",
];

function generateCoachReply(
  rawInput: string,
  transactions: Transaction[],
  goal: SavingsGoal,
  metrics: DashboardMetrics,
): string {
  const text = rawInput.trim().toLowerCase();
  const topCat = metrics.categoryBreakdown[0];

  // Parse any rupee amount in the question (e.g. "afford 250", "buy shoes for ₹1,500")
  const currencyMatch = rawInput.match(/(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d{1,2})?)/i);
  const plainMatch = rawInput.match(/\b([\d,]+(?:\.\d{1,2})?)\b/);
  const matchedRaw = currencyMatch?.[1] ?? plainMatch?.[1] ?? null;
  const parsedAmount = matchedRaw ? Number(matchedRaw.replace(/,/g, '')) : null;

  // Affordability check when user mentions afford/buy/spend/cost + an amount
  if (
    parsedAmount &&
    parsedAmount > 0 &&
    /(afford|buy|spend|cost|order|get|worth|grab|eat|pizza|coffee|movie)/i.test(text)
  ) {
    const newBalance = metrics.balance - parsedAmount;
    const newRemaining = Math.max(0, goal.targetAmount - Math.max(0, newBalance));
    const newDaily =
      metrics.daysRemaining > 0 && newRemaining > 0
        ? Math.ceil(newRemaining / metrics.daysRemaining)
        : 0;
    const extraDaily = Math.max(0, newDaily - metrics.dailyNeeded);
    const overBudget =
      goal.monthlyBudget > 0 && metrics.monthOut + parsedAmount > goal.monthlyBudget;

    if (newBalance < 0) {
      return `Real talk: ${formatINR(parsedAmount)} would push your balance to ${formatINR(newBalance)} (in the red). Maybe wait for your next pocket money drop or split it with friends so ${goal.title} stays safe.`;
    }
    if (overBudget) {
      return `You technically have ${formatINR(metrics.balance)} left, but spending ${formatINR(parsedAmount)} pushes you past your ${formatINR(goal.monthlyBudget)} monthly budget by ${formatINR(metrics.monthOut + parsedAmount - goal.monthlyBudget)}. Your ${goal.title} target would jump to ${formatINR(newDaily)}/day. Skip or swap for a cheaper option?`;
    }
    if (metrics.daysRemaining > 0 && metrics.goalRemaining > 0) {
      return `You can afford ${formatINR(parsedAmount)} — your balance becomes ${formatINR(newBalance)}. Just a heads-up: your ${goal.title} pace shifts from ${formatINR(metrics.dailyNeeded)}/day to ${formatINR(newDaily)}/day (+${formatINR(extraDaily)}/day). Totally your call, just keep it balanced.`;
    }
    return `You're good! After spending ${formatINR(parsedAmount)}, your balance sits at ${formatINR(newBalance)} and your ${goal.title} goal stays locked in.`;
  }

  // Goal status
  if (/(goal|target|save|daily|headphone|reach|progress|plan|when)/i.test(text)) {
    if (goal.targetAmount <= 0) {
      return "You haven't set a goal yet! Jump to the Goals tab, pick something fun (like headphones, a trip, or new kicks), add a target date, and I'll calculate your exact daily game plan.";
    }
    if (metrics.goalRemaining === 0) {
      return `Huge W! You already hit ${formatINR(goal.targetAmount)} for ${goal.title} (balance: ${formatINR(metrics.balance)}). Time to celebrate or set your next big goal in the Goals tab.`;
    }
    if (metrics.daysRemaining < 0) {
      return `Your target date for ${goal.title} passed, and you're only ${formatINR(metrics.goalRemaining)} short (${metrics.goalPercent}% done). Hop into Goals and bump the date forward — I'll reset your daily number.`;
    }
    if (metrics.daysRemaining === 0) {
      return `Today is deadline day for ${goal.title}! You still need ${formatINR(metrics.goalRemaining)}. Keep today low-spend and lock it in.`;
    }
    return `You're ${metrics.goalPercent}% locked in on ${goal.title} (${formatINR(metrics.goalSaved)} of ${formatINR(goal.targetAmount)}). Still need ${formatINR(metrics.goalRemaining)} across ${metrics.daysRemaining} days — that's just ${formatINR(metrics.dailyNeeded)}/day. Stay steady and you've got this.`;
  }

  // Overspending / category breakdown
  if (/(overspend|snack|food|category|where|most|leak|drain|broke|cut|spend)/i.test(text)) {
    if (!topCat || metrics.totalOut === 0) {
      return "Zero expenses logged yet — clean slate! Once you record a few spends, I'll spotlight exactly where your pocket money goes.";
    }
    const trim25 = Math.round(topCat.value * 0.25);
    const daysSaved =
      metrics.dailyNeeded > 0 ? Math.floor(trim25 / metrics.dailyNeeded) : 0;
    return `Biggest spend alert: ${topCat.name} is eating ${topCat.percent}% of your total outflow (${formatINR(topCat.value)} of ${formatINR(metrics.totalOut)}). If you trim just 25% (${formatINR(trim25)}), you move straight toward ${goal.title}${daysSaved > 0 ? ` — that's about ${daysSaved} day${daysSaved === 1 ? '' : 's'} faster` : ''}.`;
  }

  // Weekly / Monthly recap
  if (/(week|month|recap|summary|budget|balance|cash|flow|report)/i.test(text)) {
    const netWeek = metrics.weekIn - metrics.weekOut;
    const budgetNote =
      goal.monthlyBudget > 0
        ? ` Monthly budget: ${formatINR(metrics.monthOut)} / ${formatINR(goal.monthlyBudget)} (${metrics.budgetPercent}%).`
        : '';
    return `Last 7 days recap: ${formatINR(metrics.weekIn)} in, ${formatINR(metrics.weekOut)} out (net ${netWeek >= 0 ? '+' : ''}${formatINR(netWeek)}). Current balance is ${formatINR(metrics.balance)}.${budgetNote}`;
  }

  // Streak / no-spend habit
  if (/(streak|no.?spend|habit|discipline|badge|milestone|active|last)/i.test(text)) {
    const unlocked = metrics.milestones.filter((m) => m.unlocked).length;
    if (metrics.daysSinceLastEntry !== null && metrics.daysSinceLastEntry >= 3) {
      return `It's been ${metrics.daysSinceLastEntry} days since your last logged entry. Quick check-in keeps your stats honest — you've already unlocked ${unlocked}/${metrics.milestones.length} badges.`;
    }
    if (metrics.noSpendStreak >= 2) {
      return `You're in your no-spend era: ${metrics.noSpendStreak} straight days with zero expenses logged! Plus ${unlocked}/${metrics.milestones.length} milestone badges unlocked.`;
    }
    return `No active multi-day no-spend streak right now — totally normal. Skip one impulse spend tomorrow to kick off Day 1! Badges unlocked: ${unlocked}/${metrics.milestones.length}.`;
  }

  // Practical tips to save faster
  if (/(tip|faster|advice|hack|idea|help|student|trick|how to)/i.test(text)) {
    const tip1 = topCat
      ? `1) Pause 1 impulse ${topCat.name} buy this week (currently ${topCat.percent}% of spend).`
      : '1) Log every small spend right away — awareness saves more than strict rules.';
    const tip2 =
      metrics.dailyNeeded > 0
        ? `2) Park ${formatINR(metrics.dailyNeeded)}/day aside first before hitting the canteen.`
        : '2) Pick your next savings target in Goals so every rupee has a mission.';
    const tip3 = '3) Try a 48-hour cool-off rule before ordering anything over ₹200.';
    return `Three quick moves for you:\n${tip1}\n${tip2}\n${tip3}`;
  }

  // Greetings
  if (/(hi|hey|hello|yo|sup|what's up|gm|good)/i.test(text)) {
    return `Hey! I'm your built-in MoneyWise Coach (100% offline, zero API keys). You have ${formatINR(metrics.balance)} right now and ${transactions.length} saved entries. Ask me about your goal, overspending, weekly recap, or type something like "Can I afford ₹200?"`;
  }

  // Default smart summary reply
  return `Here's your live snapshot: balance ${formatINR(metrics.balance)}, ${metrics.goalPercent}% toward ${goal.title}${metrics.daysRemaining > 0 && metrics.goalRemaining > 0 ? ` (${formatINR(metrics.dailyNeeded)}/day needed)` : ''}. Try asking "Where am I overspending?", "Can I afford ₹200?", or "Tips to save faster".`;
}

export function MoneyCoach({ transactions, goal, metrics }: MoneyCoachProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      sender: 'coach',
      text: `Hey! I'm your offline MoneyWise Coach — zero API keys, just real math from your entries. Ask about your goal, spending leaks, or type "Can I afford ₹200?"`,
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    const replyText = generateCoachReply(trimmed, transactions, goal, metrics);
    const coachMsg: ChatMessage = {
      id: `c-${Date.now() + 1}`,
      sender: 'coach',
      text: replyText,
    };
    setMessages((prev) => [...prev.slice(-18), userMsg, coachMsg]);
    setInput('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex flex-col items-end">
      {open && (
        <section
          aria-label="MoneyWise Coach chat"
          className="mw-panel-solid mb-3 w-[calc(100vw-2rem)] sm:w-[370px] rounded-2xl overflow-hidden flex flex-col max-h-[min(520px,74vh)] mw-page-enter"
        >
          {/* Coach Header */}
          <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/[0.09]">
            <div className="flex items-center gap-2.5 min-w-0">
              <CoachBotIcon size={32} />
              <div className="min-w-0">
                <p className="font-display text-sm font-semibold text-white leading-tight">
                  MoneyWise Coach
                </p>
                <p className="text-[11px] text-slate-400 leading-tight truncate">
                  Offline · Reads your live goals &amp; spends
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close coach"
              className="h-8 w-8 flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-white/[0.07] transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[86%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed whitespace-pre-line ${
                    m.sender === 'user'
                      ? 'bg-[#d4af37] text-slate-950 font-medium rounded-br-sm'
                      : 'bg-white/[0.06] text-slate-100 border border-white/[0.09] rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            <div ref={endRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3.5 pb-2 pt-1.5 border-t border-white/[0.06] flex gap-1.5 overflow-x-auto">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-slate-200 bg-white/[0.05] hover:bg-emerald-500/20 hover:text-emerald-200 border border-white/[0.08] transition-colors whitespace-nowrap shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 p-3 border-t border-white/[0.08] bg-[#060911]/60"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask "Can I afford ₹250?"'
              aria-label="Ask MoneyWise Coach"
              className="mw-input flex-1 rounded-xl px-3.5 py-2 text-xs sm:text-sm"
            />
            <button
              type="submit"
              aria-label="Send message"
              className="mw-btn-emerald h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </section>
      )}

      {/* Futuristic Bot Launcher Button */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`group inline-flex items-center justify-center rounded-2xl transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/70 ${
          open
            ? 'mw-panel-solid h-12 px-4 gap-2 text-sm font-semibold text-slate-100 hover:border-amber-400/45'
            : 'relative mw-panel-solid h-14 px-3.5 gap-2.5 border border-[#e4be52]/45 shadow-[0_14px_38px_-10px_rgba(16,185,129,0.45),0_0_24px_-8px_rgba(228,190,82,0.5)] hover:-translate-y-0.5 hover:border-emerald-400/70'
        }`}
        aria-expanded={open}
        aria-label={open ? 'Hide MoneyWise Coach bot' : 'Open MoneyWise Coach bot'}
      >
        {open ? (
          <>
            <X className="h-4.5 w-4.5 text-amber-300" />
            <span>Close</span>
          </>
        ) : (
          <>
            <span className="transition-transform duration-200 group-hover:scale-105 group-hover:-rotate-3">
              <CoachBotIcon size={36} />
            </span>
            <span className="text-left pr-1 leading-tight hidden sm:block">
              <span className="block font-display text-sm font-semibold text-white">
                Coach Bot
              </span>
              <span className="block text-[10px] text-emerald-300 font-medium">
                Ask goals &amp; spends
              </span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}
