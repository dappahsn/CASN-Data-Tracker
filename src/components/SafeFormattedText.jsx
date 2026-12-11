import React from 'react';

const INLINE_TAG_RE = /<(\/?)(b|strong|i|em|u|br|p|li|ul|ol)\b[^>]*>/gi;

/**
 * Renderer teks persyaratan BKN berbasis React Virtual DOM murni (tanpa injeksi raw HTML ke DOM).
 * Mencegah serangan DOM XSS 100% karena seluruh teks dirender sebagai text node React yang di-escape otomatis,
 * dan hanya tag format teks sederhana (`b`, `strong`, `i`, `em`, `u`, `br`) yang diubah menjadi elemen React aman.
 */
export default function SafeFormattedText({ text = '', className = '' }) {
  const nodes = React.useMemo(() => parseSafeNodes(String(text || '')), [text]);
  return <div className={className}>{nodes}</div>;
}

function decodeBasicEntities(str) {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function stripUnknownTags(input) {
  return input.replace(/<\/?([a-zA-Z0-9]+)[^>]*>/g, (full, tagName) => {
    const t = tagName.toLowerCase();
    if (['b', 'strong', 'i', 'em', 'u', 'br', 'p', 'li', 'ul', 'ol'].includes(t)) {
      return full;
    }
    return '';
  });
}

function appendTextWithNewlines(target, rawSegment, keyPrefix) {
  const clean = decodeBasicEntities(rawSegment);
  const lines = clean.split(/\r?\n/);
  lines.forEach((line, idx) => {
    if (line) target.push(line);
    if (idx < lines.length - 1) {
      target.push(<br key={`${keyPrefix}-nl-${idx}`} />);
    }
  });
}

function parseSafeNodes(rawInput) {
  if (!rawInput) return null;
  const cleaned = stripUnknownTags(rawInput);

  // Stack frame untuk mendukung bold/italic/underline bersarang dengan aman
  const root = { tag: 'root', children: [] };
  const stack = [root];
  let lastIndex = 0;
  let keyCounter = 0;

  INLINE_TAG_RE.lastIndex = 0;
  let match;
  while ((match = INLINE_TAG_RE.exec(cleaned)) !== null) {
    const [fullMatch, slash, rawTag] = match;
    const tag = rawTag.toLowerCase();
    const isClosing = slash === '/';

    if (match.index > lastIndex) {
      appendTextWithNewlines(
        stack[stack.length - 1].children,
        cleaned.slice(lastIndex, match.index),
        `t-${keyCounter++}`,
      );
    }
    lastIndex = match.index + fullMatch.length;

    if (tag === 'br') {
      stack[stack.length - 1].children.push(<br key={`br-${keyCounter++}`} />);
      continue;
    }

    if (tag === 'p' || tag === 'li') {
      if (isClosing) {
        stack[stack.length - 1].children.push(<br key={`p-${keyCounter++}`} />);
      } else if (tag === 'li') {
        stack[stack.length - 1].children.push('• ');
      }
      continue;
    }

    if (tag === 'ul' || tag === 'ol') {
      continue;
    }

    const normalizedTag = tag === 'b' ? 'strong' : tag === 'i' ? 'em' : tag;

    if (!isClosing) {
      if (stack.length < 6) {
        stack.push({ tag: normalizedTag, children: [] });
      }
    } else if (stack.length > 1) {
      const frame = stack.pop();
      const key = `el-${keyCounter++}`;
      const el =
        frame.tag === 'strong' ? (
          <strong key={key}>{frame.children}</strong>
        ) : frame.tag === 'em' ? (
          <em key={key}>{frame.children}</em>
        ) : (
          <u key={key}>{frame.children}</u>
        );
      stack[stack.length - 1].children.push(el);
    }
  }

  if (lastIndex < cleaned.length) {
    appendTextWithNewlines(stack[stack.length - 1].children, cleaned.slice(lastIndex), `tail-${keyCounter++}`);
  }

  // Tutup tag yang tidak ditutup sempurna di sumber data
  while (stack.length > 1) {
    const frame = stack.pop();
    const key = `unclosed-${keyCounter++}`;
    const el =
      frame.tag === 'strong' ? (
        <strong key={key}>{frame.children}</strong>
      ) : frame.tag === 'em' ? (
        <em key={key}>{frame.children}</em>
      ) : (
        <u key={key}>{frame.children}</u>
      );
    stack[stack.length - 1].children.push(el);
  }

  return root.children;
}
