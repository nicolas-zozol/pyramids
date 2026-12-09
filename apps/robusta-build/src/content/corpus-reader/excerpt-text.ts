import type { Nodes } from 'mdast';
import { remark } from 'remark';

const BLOCK_CONTAINERS = new Set(['root', 'blockquote', 'list', 'listItem']);

/** The excerpt as plain text, whole: markdown marks dropped, their text kept, lines and paragraphs joined by one space. */
export function excerptText(excerpt: string): string {
  return plainText(remark().parse(excerpt)).replace(/\s+/g, ' ').trim();
}

function plainText(node: Nodes): string {
  if (node.type === 'text' || node.type === 'inlineCode') {
    return node.value;
  }
  if (node.type === 'break') {
    return ' ';
  }
  if (!('children' in node)) {
    return '';
  }
  // Blocks are joined by a space, the inline nodes of one block by nothing.
  const separator = BLOCK_CONTAINERS.has(node.type) ? ' ' : '';
  return node.children.map((child) => plainText(child)).join(separator);
}
