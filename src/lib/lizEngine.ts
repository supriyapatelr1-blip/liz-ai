import { Conversation, StarterPrompt } from '../types/chat';

export const STARTER_PROMPTS: StarterPrompt[] = [
  {
    id: 'explain',
    title: 'Explain a complex idea',
    subtitle: 'Quantum computing in plain English',
    prompt: 'Explain how quantum computing works in simple, intuitive terms.',
  },
  {
    id: 'code',
    title: 'Write clean code',
    subtitle: 'A responsive React countdown hook',
    prompt: 'Write a clean TypeScript React hook for a countdown timer with pause and reset.',
  },
  {
    id: 'plan',
    title: 'Plan a project',
    subtitle: '7-day launch checklist for a website',
    prompt: 'Help me plan a realistic 7-day launch checklist for a new portfolio website.',
  },
  {
    id: 'creative',
    title: 'Brainstorm ideas',
    subtitle: 'Memorable names for a tech brand',
    prompt: 'Brainstorm 6 sleek, memorable names for a modern creative software studio.',
  },
];

export const VOICE_DEMO_SAMPLES: string[] = [
  'What can you help me accomplish today?',
  'Give me three crisp productivity habits for deep focus.',
  'Explain the difference between AI, machine learning, and deep learning.',
  'Write a short inspiring tagline for a futuristic design studio.',
];

export function createSampleConversations(): Conversation[] {
  const now = Date.now();
  const oneHourAgo = now - 1000 * 60 * 52;
  const yesterday = now - 1000 * 60 * 60 * 27;

  return [
    {
      id: 'sample-welcome',
      title: 'Getting started with LIZ AI',
      createdAt: oneHourAgo,
      updatedAt: oneHourAgo + 1000 * 40,
      messages: [
        {
          id: 'sample-m1',
          role: 'user',
          content: 'Hi LIZ, what can you help me with?',
          timestamp: oneHourAgo,
        },
        {
          id: 'sample-m2',
          role: 'assistant',
          content:
            "Hello! I'm **LIZ AI**, your local interactive assistant interface. Everything runs smoothly right in your browser with no API keys required.\n\nHere are a few things we can explore together:\n- **Writing & brainstorming** — draft messages, headlines, outlines, and brand ideas\n- **Code snippets** — generate clean TypeScript, React, Python, or CSS templates\n- **Planning & clarity** — break complex topics or projects into clear steps\n- **Quick calculations & voice** — ask math questions or tap the microphone icon to speak directly\n\nWhat would you like to work on first?",
          timestamp: oneHourAgo + 1000 * 12,
        },
      ],
    },
    {
      id: 'sample-focus',
      title: 'Deep work routine ideas',
      createdAt: yesterday,
      updatedAt: yesterday + 1000 * 65,
      messages: [
        {
          id: 'sample-m3',
          role: 'user',
          content: 'Give me a simple routine for staying focused while studying or coding.',
          timestamp: yesterday,
        },
        {
          id: 'sample-m4',
          role: 'assistant',
          content:
            "Here is a balanced focus rhythm that avoids burnout while protecting momentum:\n\n1. **Define one visible target** — write down the single deliverable you want done before opening your editor.\n2. **Work in 50 / 10 blocks** — silence notifications for 50 minutes, then step away from the screen for 10.\n3. **Keep a capture note nearby** — park distracting thoughts on paper instead of switching tabs.\n4. **Close the loop** — finish each session by noting your exact next step so restarting feels effortless.\n\nWould you like me to tailor this into a morning or evening schedule?",
          timestamp: yesterday + 1000 * 24,
        },
      ],
    },
  ];
}

/**
 * Safely evaluate basic arithmetic expressions without eval/Function.
 */
function tryEvaluateMath(input: string): string | null {
  const cleaned = input
    .toLowerCase()
    .replace(/what is|what's|calculate|solve|compute|equals|\?/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/,/g, '')
    .trim();

  if (!/^[0-9+\-*/().\s^%]+$/.test(cleaned) || cleaned.length < 3) {
    return null;
  }
  if (!/[+\-*/^%]/.test(cleaned)) {
    return null;
  }

  try {
    // Recursive descent parser for safe arithmetic evaluation
    const expr = cleaned.replace(/\s+/g, '');
    let pos = 0;

    const parseExpression = (): number => {
      let left = parseTerm();
      while (pos < expr.length && (expr[pos] === '+' || expr[pos] === '-')) {
        const op = expr[pos++];
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parsePower();
      while (pos < expr.length && (expr[pos] === '*' || expr[pos] === '/' || expr[pos] === '%')) {
        const op = expr[pos++];
        const right = parsePower();
        if (op === '*') left *= right;
        else if (op === '/') {
          if (right === 0) throw new Error('Division by zero');
          left /= right;
        } else {
          left %= right;
        }
      }
      return left;
    };

    const parsePower = (): number => {
      const base = parseFactor();
      if (pos < expr.length && expr[pos] === '^') {
        pos++;
        return Math.pow(base, parsePower());
      }
      return base;
    };

    const parseFactor = (): number => {
      if (expr[pos] === '+') {
        pos++;
        return parseFactor();
      }
      if (expr[pos] === '-') {
        pos++;
        return -parseFactor();
      }
      if (expr[pos] === '(') {
        pos++;
        const value = parseExpression();
        if (expr[pos] !== ')') throw new Error('Unmatched parenthesis');
        pos++;
        return value;
      }
      const start = pos;
      while (pos < expr.length && /[0-9.]/.test(expr[pos])) pos++;
      if (start === pos) throw new Error('Expected number');
      const num = Number(expr.slice(start, pos));
      if (!Number.isFinite(num)) throw new Error('Invalid number');
      return num;
    };

    const result = parseExpression();
    if (pos !== expr.length || !Number.isFinite(result)) return null;

    const formatted = Number.isInteger(result)
      ? result.toLocaleString('en-US')
      : Number(result.toFixed(6)).toString();

    return `The result of \`${expr}\` is **${formatted}**.`;
  } catch {
    return null;
  }
}

export function generateTitleFromMessage(text: string): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'New conversation';
  const words = cleaned.split(' ');
  const short = words.slice(0, 6).join(' ');
  return short.length < cleaned.length ? `${short}…` : short;
}

export function generateLizResponse(userInput: string, historyLength: number): string {
  const raw = userInput.trim();
  const q = raw.toLowerCase();

  // Check safe arithmetic first
  const mathResult = tryEvaluateMath(raw);
  if (mathResult) {
    return `${mathResult}\n\nNeed a follow-up conversion, percentage breakdown, or formula? Just ask.`;
  }

  // Greetings
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|greetings|yo|sup)\b/.test(q) && q.length < 40) {
    const greetings = [
      "Hello! It's great to see you. What would you like to explore, build, or write today?",
      "Hey there! I'm ready whenever you are. You can type a question or tap the microphone to talk.",
      "Hi! How can I help make your day smoother? Ask me to brainstorm, draft text, explain a topic, or write code.",
    ];
    return greetings[historyLength % greetings.length];
  }

  // Identity / About LIZ AI
  if (q.includes('who are you') || q.includes('what is liz') || q.includes('what are you') || q.includes('your name')) {
    return "I'm **LIZ AI** — a sleek, dark-mode conversational assistant interface designed to feel calm, fast, and effortless on desktop and mobile.\n\nRight now, I'm running entirely on the **frontend** with local browser storage for your message history and free Web Speech API support for voice dictation. No paid APIs or API keys are required.";
  }

  // Time & Date
  if (/\b(what time|current time|what date|today's date|what day is it)\b/.test(q)) {
    const now = new Date();
    const formattedDate = now.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
    const formattedTime = now.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
    return `Right now it's **${formattedTime}** on **${formattedDate}** (based on your device's local clock).`;
  }

  // Quantum computing explanation
  if (q.includes('quantum')) {
    return "Think of a regular computer like a library where a reader checks **one book at a time**. Every bit is strictly either a `0` or a `1`.\n\nA **quantum computer** uses **qubits** instead:\n- **Superposition** — before you measure a qubit, it can represent a blend of both `0` and `1` at the same time.\n- **Entanglement** — two qubits can be linked so the state of one immediately relates to the state of the other, even across distance.\n- **Interference** — quantum algorithms amplify the paths leading to the right answer and cancel out wrong ones.\n\nBecause of this, quantum computers aren't just \"faster laptops\" — they excel at very specific puzzles like simulating molecules, optimizing complex logistics, and factoring huge numbers.";
  }

  // AI vs ML vs Deep Learning
  if (q.includes('machine learning') || q.includes('deep learning')) {
    return "Here is the simplest way to picture how the three fit together — like nested circles:\n\n- **Artificial Intelligence (AI)** is the broad umbrella: any software designed to perform tasks that typically require human judgment, like language, vision, or planning.\n- **Machine Learning (ML)** is a subset of AI where systems learn patterns from examples instead of following strictly hand-written rules.\n- **Deep Learning** is a specialized type of ML using multi-layered neural networks, which excel at complex inputs like speech, photography, and natural writing.\n\nWant a real-world example of each in everyday apps?";
  }

  // Code: React / TypeScript countdown hook
  if (q.includes('countdown') || (q.includes('hook') && q.includes('react'))) {
    return "Here is a clean, production-ready **TypeScript** React countdown hook with start, pause, and reset controls:\n\n```tsx\nimport { useCallback, useEffect, useState } from 'react';\n\nexport function useCountdown(initialSeconds: number) {\n  const [seconds, setSeconds] = useState(initialSeconds);\n  const [isRunning, setIsRunning] = useState(false);\n\n  useEffect(() => {\n    if (!isRunning || seconds <= 0) return;\n    const timer = window.setInterval(() => {\n      setSeconds((prev) => {\n        if (prev <= 1) {\n          setIsRunning(false);\n          return 0;\n        }\n        return prev - 1;\n      });\n    }, 1000);\n    return () => window.clearInterval(timer);\n  }, [isRunning, seconds]);\n\n  const start = useCallback(() => setIsRunning(true), []);\n  const pause = useCallback(() => setIsRunning(false), []);\n  const reset = useCallback(() => {\n    setIsRunning(false);\n    setSeconds(initialSeconds);\n  }, [initialSeconds]);\n\n  return { seconds, isRunning, start, pause, reset };\n}\n```\n\nYou can also add a callback when `seconds` hits `0` if you want to trigger a notification or chime.";
  }

  // General coding requests
  if (/\b(code|python|javascript|typescript|html|css|function|api|script|sql|component)\b/.test(q)) {
    if (q.includes('python')) {
      return "Here is a concise, readable **Python** starter example you can adapt quickly:\n\n```python\ndef summarize_tasks(tasks: list[dict]) -> dict:\n    completed = [t['title'] for t in tasks if t.get('done')]\n    remaining = [t['title'] for t in tasks if not t.get('done')]\n    return {\n        'completed_count': len(completed),\n        'remaining_count': len(remaining),\n        'next_up': remaining[0] if remaining else None,\n    }\n```\n\nShare the exact inputs and expected output you're working with and I'll tailor the logic to match.";
    }
    if (q.includes('css') || q.includes('tailwind') || q.includes('glow')) {
      return "Here is a crisp dark-mode **CSS** surface glow inspired by subtle glass lighting:\n\n```css\n.glow-card {\n  background: rgba(18, 22, 38, 0.85);\n  border: 1px solid rgba(139, 92, 246, 0.28);\n  border-radius: 16px;\n  box-shadow:\n    0 0 0 1px rgba(59, 130, 246, 0.14),\n    0 18px 42px -20px rgba(139, 92, 246, 0.5);\n  transition: transform 180ms ease, border-color 180ms ease;\n}\n\n.glow-card:hover {\n  transform: translateY(-2px);\n  border-color: rgba(96, 165, 250, 0.45);\n}\n```\n\nKeep glow opacity restrained so text contrast stays crisp and comfortable to read.";
    }
    return "Here is a clean **TypeScript** utility pattern to build from:\n\n```ts\nexport function debounce<T extends (...args: unknown[]) => void>(\n  fn: T,\n  delayMs = 250\n) {\n  let timer: ReturnType<typeof setTimeout> | undefined;\n  return (...args: Parameters<T>) => {\n    if (timer) clearTimeout(timer);\n    timer = setTimeout(() => fn(...args), delayMs);\n  };\n}\n```\n\nTell me which language or framework you prefer and I can generate the specific structure you need.";
  }

  // Launch plan / project checklist
  if (q.includes('checklist') || q.includes('launch') || q.includes('plan')) {
    return "Here is a realistic **7-day website launch plan** that keeps scope tight and momentum high:\n\n1. **Day 1 — Goal & structure**: lock your headline, audience, and 3 core sections before designing.\n2. **Day 2 — Copy & visuals**: write crisp copy and curate or create your hero and project imagery.\n3. **Day 3 — Layout & typography**: build the desktop layout with generous whitespace and clear contrast.\n4. **Day 4 — Mobile polish**: check touch targets, wrapping, spacing, and navigation on smaller screens.\n5. **Day 5 — Interactive states**: verify every button, link, form validation, and empty state.\n6. **Day 6 — Speed & SEO**: update page title, meta description, social preview tags, and image sizes.\n7. **Day 7 — Soft launch & feedback**: share with 3 trusted peers, fix quick wins, and publish.\n\nIf you'd like, tell me your project topic and I'll customize each day around it.";
  }

  // Brand names / brainstorming
  if (q.includes('name') || q.includes('brainstorm') || q.includes('tagline') || q.includes('studio')) {
    if (q.includes('tagline')) {
      return "Here are three crisp taglines with a modern, futuristic tone:\n\n- **\"Clarity at the speed of thought.\"**\n- **\"Where calm precision meets bold design.\"**\n- **\"Interfaces shaped for what comes next.\"**\n\nDo you prefer something minimal and poetic, or sharp and energetic?";
    }
    return "Here are **6 sleek, memorable studio name directions**:\n\n1. **Velora** — fluid, light, and refined\n2. **Northgrid** — structured, technical, and dependable\n3. **Kestrel Labs** — agile, sharp, and product-focused\n4. **Solis Digital** — warm clarity meets modern software\n5. **Cinder & Blue** — editorial contrast with memorable rhythm\n6. **Aetherframe** — architectural and future-facing\n\nPick the vibe closest to your audience and I can spin up 10 more variations with taglines.";
  }

  // Productivity habits
  if (q.includes('productivity') || q.includes('focus') || q.includes('habit')) {
    return "Three high-leverage habits that consistently protect deep focus:\n\n- **Start with creation before consumption** — spend the first 45 minutes building before checking messages or feeds.\n- **Batch shallow tasks** — answer email and admin messages in two short windows instead of letting them slice up your day.\n- **Write tomorrow's first move tonight** — ending your session with one concrete starting task removes morning friction.\n\nWant help turning those into a lightweight daily checklist?";
  }

  // Jokes / fun
  if (q.includes('joke') || q.includes('funny')) {
    return "Why do programmers prefer dark mode?\n\nBecause light attracts bugs.\n\n*(Still beats debugging a missing semicolon at midnight.)*";
  }

  // Help / capabilities
  if (q.includes('help') || q.includes('what can you do') || q.includes('capabilities')) {
    return "I'm designed to be a fast, focused assistant workspace right in your browser:\n\n- **Chat naturally** — ask for explanations, plans, code snippets, or creative brainstorming\n- **Voice input** — click the microphone button to dictate messages hands-free\n- **Local message history** — every conversation stays organized in the sidebar and saves automatically on your device\n- **Audio playback** — click the speaker icon under any reply to hear it read aloud\n- **No API keys needed** — everything works immediately out of the box";
  }

  // Gratitude
  if (/^(thanks|thank you|appreciate it|awesome|cool|great|nice)/.test(q)) {
    return "You're very welcome! Anytime you need a fresh idea, clean snippet, or quick answer, I'm right here.";
  }

  // Thoughtful contextual fallback
  const excerpt = raw.length > 90 ? `${raw.slice(0, 87).trim()}…` : raw;
  return `I hear you — you're asking about **"${excerpt}"**.\n\nBecause I'm currently running in frontend-only mode (no external API keys required), I generate fast, structured responses directly in your browser. Here is a helpful way to break this topic down:\n\n- **Define the core goal** — clarify what a great outcome looks like in one sentence.\n- **Identify the first constraint** — time, scope, style, or technical requirement.\n- **Draft a small testable version** — refine from something tangible rather than aiming for perfection on step one.\n\nIf you'd like, try asking me to **write a code snippet**, **build a checklist**, **calculate math**, **explain a concept**, or **brainstorm names** related to this.`;
}
