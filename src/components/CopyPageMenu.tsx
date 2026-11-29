"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy, X } from "lucide-react";

interface CopyPageMenuProps {
  markdown: string;
  markdownUrl?: string;
}

function MarkdownIcon() {
  return (
    <svg
      viewBox="0 0 20 14"
      fill="none"
      className="h-4 w-4 text-zinc-400"
      aria-hidden="true"
    >
      <rect
        x="0.75"
        y="0.75"
        width="18.5"
        height="12.5"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <path
        d="M3.5 10V4l2.2 2.7L7.9 4v6M12.5 4v6m-2-2 2 2 2-2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function V0Icon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className="h-4 w-4 text-zinc-400"
      aria-hidden="true"
    >
      <path d="M14.2 4h5.3c.8 0 1.5.7 1.5 1.5v5.3h-1.8V7.1l-6.6 6.6-1.3-1.3 6.6-6.6h-3.7V4ZM3 6.5h2.2l3.8 8.3 3.8-8.3H15L9.9 18H8.1L3 6.5Z" />
    </svg>
  );
}

function ChatGptIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className="h-4 w-4 text-zinc-400"
      aria-hidden="true"
    >
      <path d="M12 3a4.5 4.5 0 0 1 4.2 2.9 4.5 4.5 0 0 1 3 6.4 4.5 4.5 0 0 1-1.9 6.8 4.5 4.5 0 0 1-7.3 1.7 4.5 4.5 0 0 1-6.8-2.4 4.5 4.5 0 0 1 1-6.9A4.5 4.5 0 0 1 7.8 4.9 4.5 4.5 0 0 1 12 3Z" />
      <circle cx="12" cy="12" r="2.2" />
    </svg>
  );
}

function ClaudeIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      className="h-4 w-4 text-zinc-400"
      aria-hidden="true"
    >
      <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" />
    </svg>
  );
}

function SciraIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 text-zinc-400"
      aria-hidden="true"
    >
      <path d="M17.5 14.5A6.5 6.5 0 0 1 9.5 6.5a6.5 6.5 0 1 0 8 8Z" />
      <path d="M16 4v3M14.5 5.5h3" />
    </svg>
  );
}

export function CopyPageMenu({ markdown, markdownUrl }: CopyPageMenuProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        setShowModal(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleCopy() {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const aiPrompt = encodeURIComponent(
    `Use this PortfolioSync documentation and context to help me integrate my portfolio:\n\n${markdown.slice(0, 6000)}`
  );

  const aiLinks = [
    {
      label: "Open in v0",
      href: `https://v0.dev/?q=${aiPrompt}`,
      icon: <V0Icon />,
    },
    {
      label: "Open in ChatGPT",
      href: `https://chatgpt.com/?q=${aiPrompt}`,
      icon: <ChatGptIcon />,
    },
    {
      label: "Open in Claude",
      href: `https://claude.ai/new?q=${aiPrompt}`,
      icon: <ClaudeIcon />,
    },
    {
      label: "Open in Scira",
      href: `https://scira.ai/?q=${aiPrompt}`,
      icon: <SciraIcon />,
    },
  ];

  return (
    <>
      <div ref={containerRef} className="relative inline-flex shrink-0">
        <div className="inline-flex items-center rounded-lg border border-zinc-800 bg-zinc-900 shadow-sm">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 rounded-l-lg cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span className="text-emerald-300">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-zinc-400" />
                <span>Copy Page</span>
              </>
            )}
          </button>

          <span className="h-5 w-px bg-zinc-800" aria-hidden="true" />

          <button
            type="button"
            aria-label="Open Copy Page options"
            aria-expanded={open}
            onClick={() => setOpen((prev) => !prev)}
            className="inline-flex items-center justify-center px-2 py-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-zinc-200 rounded-r-lg cursor-pointer"
          >
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-150 ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {open && (
          <div className="absolute right-0 top-full z-40 mt-2 w-52 rounded-xl border border-zinc-800 bg-zinc-950/95 p-1.5 shadow-2xl backdrop-blur">
            {markdownUrl ? (
              <a
                href={markdownUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900"
              >
                <MarkdownIcon />
                <span>View as Markdown</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setShowModal(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-zinc-200 transition hover:bg-zinc-900 cursor-pointer"
              >
                <MarkdownIcon />
                <span>View as Markdown</span>
              </button>
            )}

            {aiLinks.map((item) => (
              <a
                key={item.label}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-900"
              >
                {item.icon}
                <span>{item.label}</span>
              </a>
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <MarkdownIcon />
                Page Markdown
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-900 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
            <pre className="max-h-[70vh] overflow-auto p-5 text-xs leading-relaxed text-zinc-300 font-mono whitespace-pre-wrap break-words">
              <code>{markdown}</code>
            </pre>
          </div>
        </div>
      )}
    </>
  );
}
