import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

/** Renders extracted Markdown. Raw HTML in the source is not rendered. */
export function MarkdownView({ markdown }: { markdown: string }) {
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node, ...props }) => {
            void node;
            return <a {...props} target="_blank" rel="noopener noreferrer" />;
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
