import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import { Check, Copy, Zap } from 'lucide-react';

export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');
}

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).join('');
  }
  if (node && typeof node === 'object' && 'props' in node) {
    const props = (node as { props?: { children?: React.ReactNode } }).props;
    return extractText(props?.children);
  }
  return '';
}

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const lang = match ? match[1] : 'code';
  const rawCode = extractText(children).replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="my-6 overflow-hidden rounded-[14px] border-[1.4px] border-[#141416] bg-[#141416] shadow-[3px_3px_0px_#141416]">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
          <span className="ml-2 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
            {lang}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-md border border-zinc-700 bg-[#1F1F23] px-2.5 py-1 font-mono text-[11px] text-zinc-300 transition-colors hover:border-zinc-500 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#DDF247]" />
              <span className="text-[#DDF247]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-4 font-mono text-[13px] leading-relaxed text-zinc-100">
        <code className={className}>{children}</code>
      </div>
    </div>
  );
}

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  return (
    <div className="prose-neargrab text-[15.5px] leading-[1.75] text-[#141416]">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{
          h1: ({ children }) => {
            const id = slugifyHeading(extractText(children));
            return (
              <h1
                id={id}
                className="mt-8 mb-4 text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-[#141416]"
              >
                {children}
              </h1>
            );
          },
          h2: ({ children }) => {
            const id = slugifyHeading(extractText(children));
            return (
              <h2
                id={id}
                className="mt-8 mb-3 scroll-mt-6 text-[21px] sm:text-[23px] font-bold tracking-[-0.02em] text-[#141416]"
              >
                {children}
              </h2>
            );
          },
          h3: ({ children }) => {
            const id = slugifyHeading(extractText(children));
            return (
              <h3
                id={id}
                className="mt-6 mb-2.5 scroll-mt-6 text-[17.5px] sm:text-[18.5px] font-bold tracking-[-0.015em] text-[#141416]"
              >
                {children}
              </h3>
            );
          },
          p: ({ children }) => (
            <p className="my-4 text-zinc-800">{children}</p>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-[#141416] underline decoration-[#DDF247] decoration-2 underline-offset-4 hover:bg-[#DDF247]/40"
            >
              {children}
            </a>
          ),
          ul: ({ children }) => (
            <ul className="my-4 list-disc space-y-1.5 pl-6 text-zinc-800">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="my-4 list-decimal space-y-1.5 pl-6 text-zinc-800">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote className="my-6 flex items-start gap-3 rounded-[14px] border-[1.4px] border-[#141416] border-l-[8px] border-l-[#DDF247] bg-kpi-cream p-4 shadow-[2px_2px_0px_#141416]">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#141416] bg-[#DDF247]">
                <Zap className="h-3.5 w-3.5 text-[#141416]" />
              </span>
              <div className="min-w-0 flex-1 text-[14.5px] leading-relaxed text-[#141416] [&>p]:my-0">
                {children}
              </div>
            </blockquote>
          ),
          pre: ({ children }) => <>{children}</>,
          code: ({ className, children, ...props }) => {
            const isBlock = Boolean(className && /language-/.test(className));
            if (isBlock) {
              return <CodeBlock className={className}>{children}</CodeBlock>;
            }
            const text = extractText(children);
            if (text.includes('\n')) {
              return <CodeBlock className={className}>{children}</CodeBlock>;
            }
            return (
              <code
                {...props}
                className="rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[13px] font-medium text-[#0D9488]"
              >
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="my-6 overflow-x-auto rounded-[12px] border-[1.4px] border-[#141416]">
              <table className="w-full border-collapse text-left text-[14px]">
                {children}
              </table>
            </div>
          ),
          thead: ({ children }) => (
            <thead className="border-b-[1.4px] border-[#141416] bg-zinc-100 font-mono text-[12px] uppercase tracking-wider">
              {children}
            </thead>
          ),
          th: ({ children }) => <th className="px-4 py-2.5 font-semibold">{children}</th>,
          td: ({ children }) => (
            <td className="border-t border-zinc-200 px-4 py-2.5 text-zinc-700">
              {children}
            </td>
          ),
          hr: () => <hr className="my-8 border-t-[1.4px] border-zinc-200" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}

