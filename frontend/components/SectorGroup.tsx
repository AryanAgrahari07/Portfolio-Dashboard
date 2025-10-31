import { useMemo, useState } from 'react';
import PortfolioTable from './PortfolioTable';

type HoldingRow = {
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

type SectorGroupType = {
  sector: string;
  totalInvestment: number | null;
  totalPresentValue: number | null;
  totalGainLoss: number | null;
  holdings: HoldingRow[];
};

export default function SectorGroup({ group }: { group: SectorGroupType }) {
  const [open, setOpen] = useState(true);

  const header = useMemo(() => {
    const gl = group.totalGainLoss || 0;
    const glClass = gl >= 0 ? 'gain' : 'loss';
    return (
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-gray-50 border rounded p-3 cursor-pointer" onClick={() => setOpen(!open)}>
        <div className="font-medium">{group.sector}</div>
        <div className="mt-2 sm:mt-0 flex flex-wrap gap-4 text-sm">
          <div>Investment: <span>{group.totalInvestment?.toFixed(2) ?? 'N/A'}</span></div>
          <div>Present Value: <span>{group.totalPresentValue?.toFixed(2) ?? 'N/A'}</span></div>
          <div>Gain/Loss: <span className={glClass}>{group.totalGainLoss?.toFixed(2) ?? 'N/A'}</span></div>
        </div>
      </div>
    );
  }, [group, open]);

  return (
    <div className="border rounded">
      {header}
      {open && (
        <div className="p-2 sm:p-3">
          <PortfolioTable rows={group.holdings} />
        </div>
      )}
    </div>
  );
}


