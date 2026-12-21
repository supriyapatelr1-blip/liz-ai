import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface MessageContentProps {
  content: string;
  isStreaming?: boolean;
}

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-slate-400/15 bg-[#080B14]">
      <div className="flex items-center justify-between border-b border-slate-400/10 px-4 py-2 text-xs text-[#949DB8]">
        <span className="font-mono">{language || 'code'}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[#C3CBE2] transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]/70"
          aria-label="Copy code snippet"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#60A5FA]" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="liz-scroll overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-[#E2E8F8]">
        <code>{code}</code>
      </pre>
    </div>
  );
};

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={key} className="font-semibold text-[#F6F7FD]">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={key}
          className="rounded-md bg-[#1C223A] px-1.5 py-0.5 font-mono text-[0.88em] text-[#C4B5FD]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={key} className="italic text-[#CFD6EA]">
          {token.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={key}>{token}</React.Fragment>;
  });
}

function renderTextSegment(segment: string, segIdx: number, showCursor: boolean): React.ReactNode {
  const lines = segment.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i++;
      continue;
    }

    // Bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*]\s+/, ''));
        i++;
      }
      const isLastBlock = i >= lines.length;
      blocks.push(
        <ul key={`ul-${segIdx}-${i}`} className="my-2.5 space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#D8DEF0] list-disc marker:text-[#8B5CF6]">
          {items.map((item, idx) => (
            <li key={`li-${idx}`}>
              {renderInline(item, `ul-${segIdx}-${i}-${idx}`)}
              {showCursor && isLastBlock && idx === items.length - 1 && (
                <span className="animate-liz-cursor ml-1 inline-block h-4 w-[2px] translate-y-[2px] rounded-full bg-[#8B5CF6]" />
              )}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+\.\s+/, ''));
        i++;
      }
      const isLastBlock = i >= lines.length;
      blocks.push(
        <ol key={`ol-${segIdx}-${i}`} className="my-2.5 space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#D8DEF0] list-decimal marker:font-mono marker:text-[13px] marker:text-[#60A5FA]">
          {items.map((item, idx) => (
            <li key={`oli-${idx}`}>
              {renderInline(item, `ol-${segIdx}-${i}-${idx}`)}
              {showCursor && isLastBlock && idx === items.length - 1 && (
                <span className="animate-liz-cursor ml-1 inline-block h-4 w-[2px] translate-y-[2px] rounded-full bg-[#60A5FA]" />
              )}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i])
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    const isLastBlock = i >= lines.length;
    blocks.push(
      <p key={`p-${segIdx}-${i}`} className="my-2 text-[15px] leading-[1.68] text-[#DFE4F4] first:mt-0 last:mb-0">
        {renderInline(paraLines.join(' '), `p-${segIdx}-${i}`)}
        {showCursor && isLastBlock && (
          <span className="animate-liz-cursor ml-1 inline-block h-4 w-[2px] translate-y-[2px] rounded-full bg-gradient-to-b from-[#A78BFA] to-[#60A5FA]" />
        )}
      </p>
    );
  }

  return blocks;
}

export const MessageContent: React.FC<MessageContentProps> = ({ content, isStreaming = false }) => {
  // Split out fenced code blocks safely
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const segments: Array<{ type: 'text' | 'code'; value: string; language?: string }> = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: 'text', value: content.slice(lastIndex, match.index) });
    }
    segments.push({
      type: 'code',
      language: match[1] || 'code',
      value: match[2].replace(/\n$/, ''),
    });
    lastIndex = codeBlockRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    segments.push({ type: 'text', value: content.slice(lastIndex) });
  }

  if (segments.length === 0) {
    return isStreaming ? (
      <div className="flex items-center gap-1.5 py-1.5" aria-label="LIZ AI is thinking">
        <span className="h-2 w-2 rounded-full bg-[#A78BFA] animate-bounce [animation-delay:-0.2s]" />
        <span className="h-2 w-2 rounded-full bg-[#818CF8] animate-bounce [animation-delay:-0.1s]" />
        <span className="h-2 w-2 rounded-full bg-[#60A5FA] animate-bounce" />
      </div>
    ) : null;
  }

  return (
    <div className="min-w-0 break-words">
      {segments.map((seg, idx) =>
        seg.type === 'code' ? (
          <CodeBlock key={`code-${idx}`} language={seg.language || 'code'} code={seg.value} />
        ) : (
          <React.Fragment key={`txt-${idx}`}>
            {renderTextSegment(seg.value, idx, isStreaming && idx === segments.length - 1)}
          </React.Fragment>
        )
      )}
    </div>
  );
};
