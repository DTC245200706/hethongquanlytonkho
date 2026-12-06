interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (item: T) => React.ReactNode;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  keyField: keyof T;
  emptyText?: string;
  emptyIcon?: React.ReactNode;
}

export default function DataTable<T>({ columns, data, keyField, emptyText, emptyIcon }: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant">
        {emptyIcon && <div className="mb-4 opacity-40">{emptyIcon}</div>}
        <p className="text-sm">{emptyText || 'Không có dữ liệu'}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-outline-variant bg-surface-variant/50">
            {columns.map((col) => (
              <th
                key={String(col.key)}
                className={`m3-label-large px-5 py-4 text-on-surface-variant whitespace-nowrap ${col.className || ''}`}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((item) => (
            <tr
              key={String(item[keyField])}
              className="border-b border-outline-variant/30 hover:bg-surface-variant/30 transition-colors"
            >
              {columns.map((col) => (
                <td key={String(col.key)} className={`m3-body-medium px-5 py-3.5 ${col.className || ''}`}>
                  {col.render
                    ? col.render(item)
                    : String((item as Record<string, unknown>)[String(col.key)] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
