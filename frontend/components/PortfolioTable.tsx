import { useMemo } from 'react';
import { useTable } from 'react-table';

type Row = {
  stock: string;
  exchange: string;
  sector: string;
  purchasePrice: number;
  quantity: number;
  investment: number | null;
  portfolioPercent: number | null;
  cmp: number | null;
  presentValue: number | null;
  gainLoss: number | null;
  peRatio: number | null;
  latestEarnings: string | null;
  ticker: string;
};

function fmt(val: number | null) {
  if (val === null || typeof val !== 'number') return 'N/A';
  return val.toFixed(2);
}

export default function PortfolioTable({ rows }: { rows: Row[] }) {
  const columns = useMemo(
    () => [
      { Header: 'Particulars', accessor: 'stock' },
      { Header: 'Purchase Price', accessor: 'purchasePrice', Cell: ({ value }: any) => fmt(value) },
      { Header: 'Qty', accessor: 'quantity' },
      { Header: 'Investment', accessor: 'investment', Cell: ({ value }: any) => fmt(value) },
      { Header: 'Portfolio (%)', accessor: 'portfolioPercent', Cell: ({ value }: any) => (value === null ? 'N/A' : value.toFixed(2)) },
      { Header: 'NSE/BSE', accessor: 'exchange' },
      { Header: 'CMP', accessor: 'cmp', Cell: ({ value }: any) => fmt(value) },
      { Header: 'Present Value', accessor: 'presentValue', Cell: ({ value }: any) => fmt(value) },
      { Header: 'Gain/Loss', accessor: 'gainLoss', Cell: ({ value }: any) => (
        <span className={typeof value === 'number' && value >= 0 ? 'gain' : 'loss'}>{fmt(value)}</span>
      ) },
      { Header: 'P/E Ratio', accessor: 'peRatio', Cell: ({ value }: any) => (value === null ? 'N/A' : value.toFixed(2)) },
      { Header: 'Latest Earnings', accessor: 'latestEarnings', Cell: ({ value }: any) => value || 'N/A' }
    ],
    []
  );

  const tableInstance = useTable({ columns: columns as any, data: rows });

  const { getTableProps, getTableBodyProps, headerGroups, rows: tableRows, prepareRow } = tableInstance as any;

  return (
    <div className="overflow-auto">
      <table {...getTableProps()} className="min-w-full text-sm">
        <thead className="bg-gray-100">
          {headerGroups.map((headerGroup: any) => (
            <tr {...headerGroup.getHeaderGroupProps()}>
              {headerGroup.headers.map((column: any) => (
                <th {...column.getHeaderProps()} className="text-left p-2 whitespace-nowrap">{column.render('Header')}</th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody {...getTableBodyProps()}>
          {tableRows.map((row: any) => {
            prepareRow(row);
            return (
              <tr {...row.getRowProps()} className="border-b last:border-0">
                {row.cells.map((cell: any) => (
                  <td {...cell.getCellProps()} className="p-2 whitespace-nowrap">{cell.render('Cell')}</td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}


