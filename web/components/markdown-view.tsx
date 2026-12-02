import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import type { ComponentProps } from "react";

/**
 * Markdown renderer for generated documents.
 *
 * Content is authored by our own generator, but it embeds user text. Raw HTML
 * is never enabled (react-markdown does not render HTML by default), links are
 * forced to safe protocols, and anchors get rel/target hardening.
 */
const ALLOWED_PROTOCOL = /^(https?:|mailto:|#|\/)/i;

export function MarkdownView({ content, className }: { content: string; className?: string }) {
  return (
    <div className={`prose-blueprint ${className ?? ""}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children, ...rest }: ComponentProps<"a">) => {
            const safe = typeof href === "string" && ALLOWED_PROTOCOL.test(href) ? href : undefined;
            const external = typeof safe === "string" && /^https?:/i.test(safe);
            return (
              <a
                href={safe}
                {...rest}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                {children}
              </a>
            );
          },
          table: ({ children }: ComponentProps<"table">) => (
            <div className="my-4 overflow-x-auto rounded-md border border-[color:var(--border)]">
              <table className="!my-0">{children}</table>
            </div>
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
