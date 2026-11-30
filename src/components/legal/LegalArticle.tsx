import type { ParsedMarkdown } from '@/lib/legal/markdown.mjs';

type LegalArticleProps = {
  content: ParsedMarkdown;
};

function renderInline(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={index}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

export function LegalArticle({ content }: LegalArticleProps) {
  return (
    <div className="public-container py-12 sm:py-16">
      <div className="lg:grid lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-10">
        <aside className="mb-8 lg:mb-0">
          <nav aria-label="Daftar isi" className="rounded-2xl border border-[var(--public-line)] bg-white p-4 lg:sticky lg:top-28">
            <h2 className="font-[family-name:var(--font-display)] text-sm font-bold text-[var(--public-navy)]">Daftar isi</h2>
            <ol className="mt-3 space-y-1 text-sm">
              {content.headings.map((heading) => (
                <li key={heading.id}>
                  <a
                    href={`#${heading.id}`}
                    className="inline-flex min-h-11 w-full items-center rounded-lg px-2 text-[var(--public-muted)] transition-colors hover:bg-[var(--public-blue-soft)] hover:text-[var(--public-navy)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--public-focus)]"
                  >
                    {heading.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="public-article max-w-3xl rounded-[var(--public-radius-xl)] border border-[var(--public-line)] bg-white p-6 shadow-sm sm:p-9">
          {content.blocks.map((block, index) => {
            if (block.type === 'heading') {
              if (block.level === 1) return <h1 key={index} id={block.id} className="public-title">{renderInline(block.text)}</h1>;
              return <h2 key={index} id={block.id}>{renderInline(block.text)}</h2>;
            }
            if (block.type === 'paragraph') return <p key={index}>{renderInline(block.text)}</p>;
            if (block.type === 'list') {
              const items = block.items.map((item, itemIndex) => <li key={itemIndex}>{renderInline(item)}</li>);
              return block.ordered ? <ol key={index}>{items}</ol> : <ul key={index}>{items}</ul>;
            }
            return (
              <div key={index} className="overflow-x-auto rounded-xl border border-[var(--public-line)]">
                <table className="w-full min-w-[640px] border-collapse text-sm">
                  <thead>
                    <tr>{block.head.map((cell, cellIndex) => <th key={cellIndex} scope="col">{renderInline(cell)}</th>)}</tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>
                        {row.map((cell, cellIndex) => <td key={cellIndex}>{renderInline(cell)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </article>
      </div>
    </div>
  );
}
