import React, { useState, useMemo } from 'react';

export default function DataTable({ columns, data, pageSize = 50 }) {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const filtered = useMemo(() => {
    if (!filter) return data;
    const q = filter.toLowerCase();
    return data.filter(row =>
      columns.some(col => {
        const val = col.accessor ? row[col.accessor] : col.render ? String(col.render(row) ?? '') : '';
        return String(val).toLowerCase().includes(q);
      })
    );
  }, [data, filter, columns]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    return [...filtered].sort((a, b) => {
      let va = a[sortKey], vb = b[sortKey];
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === 'string') va = va.toLowerCase();
      if (typeof vb === 'string') vb = vb.toLowerCase();
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filtered, sortKey, sortDir]);

  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginated = sorted.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div>
      <div style={{ marginBottom: 12 }}>
        <input
          placeholder="Filter..."
          value={filter}
          onChange={e => { setFilter(e.target.value); setPage(1); }}
          style={styles.filterInput}
        />
        <span style={{ marginLeft: 12, color: '#666', fontSize: 13 }}>
          {total} record{total !== 1 ? 's' : ''}
        </span>
      </div>
      <div style={styles.tableWrap}>
        <table style={styles.table}>
          <thead>
            <tr>
              {columns.map(col => (
                <th
                  key={col.key || col.accessor}
                  style={{ ...styles.th, cursor: col.accessor ? 'pointer' : 'default' }}
                  onClick={() => col.accessor && handleSort(col.accessor)}
                >
                  {col.header}
                  {sortKey === col.accessor ? (sortDir === 'asc' ? ' ↑' : ' ↓') : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={styles.empty}>No records found</td>
              </tr>
            ) : (
              paginated.map((row, i) => (
                <tr key={i} style={i % 2 === 0 ? {} : { background: '#f9fafb' }}>
                  {columns.map(col => (
                    <td key={col.key || col.accessor} style={styles.td}>
                      {col.render ? col.render(row) : row[col.accessor] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {totalPages > 1 && (
        <div style={styles.pagination}>
          <button disabled={currentPage === 1} onClick={() => setPage(p => p - 1)} style={styles.pageBtn}>‹</button>
          <span style={{ margin: '0 12px', fontSize: 13 }}>Page {currentPage} of {totalPages}</span>
          <button disabled={currentPage === totalPages} onClick={() => setPage(p => p + 1)} style={styles.pageBtn}>›</button>
        </div>
      )}
    </div>
  );
}

const styles = {
  filterInput: {
    padding: '8px 12px', border: '1px solid #ddd', borderRadius: 6,
    fontSize: 13, width: 240,
  },
  tableWrap: { overflowX: 'auto' },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13 },
  th: {
    padding: '10px 12px', textAlign: 'left', background: '#f3f4f6',
    borderBottom: '2px solid #e5e7eb', fontWeight: 600, color: '#374151',
    whiteSpace: 'nowrap',
  },
  td: { padding: '9px 12px', borderBottom: '1px solid #f0f0f0' },
  empty: { padding: 24, textAlign: 'center', color: '#999' },
  pagination: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginTop: 12 },
  pageBtn: {
    padding: '4px 12px', border: '1px solid #ddd', borderRadius: 4,
    cursor: 'pointer', background: '#fff', fontSize: 16,
  },
};
