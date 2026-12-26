'use client';

import { useMemo, useState } from 'react';
import { ENDPOINTS, METHOD_FILTERS, filterEndpoints, type Method, type MethodFilter } from '@/lib/landing';
import styles from './landing.module.css';

const METHOD_CLASS: Record<Method, string> = {
  GET: styles.methodGet,
  POST: styles.methodPost,
  PATCH: styles.methodPatch,
  DELETE: styles.methodDelete
};

/**
 * An interactive browser for the API surface: pick an HTTP method to filter the
 * route list. Filtering is a pure function from the landing data module so it
 * stays covered by unit tests.
 */
export function EndpointExplorer() {
  const [filter, setFilter] = useState<MethodFilter>('ALL');
  const visible = useMemo(() => filterEndpoints(ENDPOINTS, filter), [filter]);

  return (
    <div className={styles.explorer}>
      <div className={styles.filters} role="group" aria-label="Filter endpoints by HTTP method">
        {METHOD_FILTERS.map((value) => {
          const active = value === filter;
          return (
            <button
              key={value}
              type="button"
              className={`${styles.filterChip} ${active ? styles.filterChipActive : ''}`.trim()}
              aria-pressed={active}
              onClick={() => setFilter(value)}
            >
              {value}
              <span className={styles.filterCount}>{filterEndpoints(ENDPOINTS, value).length}</span>
            </button>
          );
        })}
      </div>

      <ul className={styles.endpoints}>
        {visible.map((endpoint) => (
          <li className={styles.endpoint} key={`${endpoint.method}-${endpoint.path}`}>
            <span className={`${styles.method} ${METHOD_CLASS[endpoint.method]}`.trim()}>{endpoint.method}</span>
            <span className={styles.endpointPath}>{endpoint.path}</span>
            <span className={styles.endpointNote}>{endpoint.note}</span>
          </li>
        ))}
      </ul>

      <p className={styles.endpointCount} aria-live="polite">
        Showing {visible.length} of {ENDPOINTS.length} routes
      </p>
    </div>
  );
}
