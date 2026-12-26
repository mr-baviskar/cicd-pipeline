'use client';

import { useMemo } from 'react';
import type { ResponseRecord } from '@/lib/types';
import styles from './json-viewer.module.css';

const TOKEN = /("(?:\\.|[^"\\])*"\s*:?)|(\b-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(\btrue\b|\bfalse\b|\bnull\b)/g;

function tokenize(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;
  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0;
    if (index > lastIndex) nodes.push(text.slice(lastIndex, index));
    const [full, str, num] = match;
    if (str) {
      const isKey = full.trimEnd().endsWith(':');
      nodes.push(
        <span key={key++} className={isKey ? styles.key : styles.str}>
          {full}
        </span>
      );
    } else if (num) {
      nodes.push(
        <span key={key++} className={styles.num}>
          {full}
        </span>
      );
    } else {
      nodes.push(
        <span key={key++} className={styles.lit}>
          {full}
        </span>
      );
    }
    lastIndex = index + full.length;
  }
  if (lastIndex < text.length) nodes.push(text.slice(lastIndex));
  return nodes;
}

/**
 * Read-only response body. JSON is pretty-printed with token colouring;
 * plain-text payloads (e.g. /metrics) render verbatim. Never injects HTML.
 */
export function JsonViewer({ data, raw, placeholder = 'No request made yet.' }: { data: unknown; raw: string; placeholder?: string }) {
  const view = useMemo(() => {
    if (typeof data === 'string') return { text: data, plain: true };
    if (data === null || data === undefined) return { text: raw || placeholder, plain: true };
    try {
      return { text: JSON.stringify(data, null, 2), plain: false };
    } catch {
      return { text: raw, plain: true };
    }
  }, [data, raw, placeholder]);

  return <pre className={styles.body}>{view.plain ? view.text : tokenize(view.text)}</pre>;
}

/** Convenience wrapper for the API console response panel. */
export function ResponseViewer({ record }: { record: ResponseRecord | null }) {
  if (!record) {
    return <JsonViewer data={null} raw="" placeholder="No request made yet. Run an endpoint to see its response." />;
  }
  return <JsonViewer data={record.data} raw={record.raw} />;
}
