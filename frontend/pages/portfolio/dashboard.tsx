import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import SectorGroup from '../../components/SectorGroup';
import { apiBase } from '../../lib/api';
import { useInterval } from '../../hooks/useInterval';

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

type FullResponse = { totalInvestment: number | null; sectors: SectorGroupType[] };

export default function Dashboard() {
  const [data, setData] = useState<FullResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      const { data } = await axios.get<FullResponse>(`${apiBase}/api/portfolio/full`);
      setData(data);
      setError(null);
    } catch (_err) {
      setError('Data temporarily unavailable');
    }
  };

  useEffect(() => { fetchData(); }, []);
  useInterval(fetchData, 15000);

  const sectors = useMemo(() => data?.sectors || [], [data]);

  return (
    <div className="min-h-screen p-4 sm:p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-xl sm:text-2xl font-semibold mb-4">Portfolio Dashboard</h1>
        {error && (
          <div className="mb-4 text-sm text-yellow-800 bg-yellow-100 border border-yellow-200 rounded p-2">
            {error}
          </div>
        )}
        <div className="space-y-4">
          {sectors.map((s) => (
            <SectorGroup key={s.sector} group={s} />
          ))}
        </div>
      </div>
    </div>
  );
}


