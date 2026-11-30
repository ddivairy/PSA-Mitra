export type MarkdownBlock =
  | { type: 'heading'; level: 1 | 2; id: string; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'table'; head: string[]; rows: string[][] };

export type ParsedMarkdown = {
  title: string;
  blocks: MarkdownBlock[];
  headings: { id: string; text: string }[];
};

export declare function parseMarkdown(source: string): ParsedMarkdown;
