import React from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

const ParetoTooltip = ({ active, payload }) => {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className="max-w-xs rounded-xl border border-neutral-200 bg-white p-3 text-xs shadow-lg">
      <p className="mb-2 font-bold text-neutral-900">{point.sebab}</p>
      <p className="text-neutral-600">Klasifikasi: <strong className="text-neutral-900">{point.kategori}</strong></p>
      <p className="text-neutral-600">Total durasi: <strong className="text-neutral-900">{point.durasi_jam.toFixed(2)} jam</strong></p>
      <p className="text-neutral-600">Frekuensi: <strong className="text-neutral-900">{point.frekuensi} kali</strong></p>
      <p className="mt-1 text-neutral-600">Kumulatif: <strong className="text-neutral-900">{point.cumulativePercent.toFixed(1)}%</strong></p>
    </div>
  );
};

const DonutTooltip = ({ active, payload }) => {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;

  return (
    <div className="rounded-xl border border-neutral-200 bg-white p-3 text-xs shadow-lg">
      <p className="font-bold text-neutral-900">{point.name}</p>
      <p className="mt-1 text-neutral-600">{point.value.toFixed(2)} jam · {point.percentage.toFixed(1)}%</p>
    </div>
  );
};

const truncateCauseLabel = value =>
  value.length > 20 ? `${value.slice(0, 18)}...` : value;

const DowntimeCauseCharts = ({
  causeLoading,
  causeData = [],
  paretoData = [],
  classificationData = [],
  totalCauseHours = 0,
  paretoMetric = 'duration',
  setParetoMetric
}) => {
  const [subGroup, setSubGroup] = React.useState('all'); // 'all' | 'Mold' | 'M/C'

  // Filter data according to selected subgroup
  const activeParetoData = React.useMemo(() => {
    let source = [...causeData];
    if (subGroup === 'Mold') {
      source = source.filter(item => item.kelompok === 'Mold' || item.sebab.toLowerCase().includes('mold') || item.sebab.toLowerCase().includes('coolpick') || item.sebab.toLowerCase().includes('ejector') || item.sebab.toLowerCase().includes('robot'));
    } else if (subGroup === 'M/C') {
      source = source.filter(item => item.kelompok === 'M/C' || item.sebab.toLowerCase().includes('konveyor') || item.sebab.toLowerCase().includes('oli') || item.sebab.toLowerCase().includes('drive') || item.sebab.toLowerCase().includes('power'));
    }

    if (source.length === 0) return paretoData;

    const metricKey = paretoMetric === 'duration' ? 'durasi_jam' : 'frekuensi';
    const sorted = source.sort((a, b) => b[metricKey] - a[metricKey]);
    const total = sorted.reduce((sum, item) => sum + item[metricKey], 0);
    let cumulative = 0;
    return sorted.map(item => {
      cumulative += item[metricKey];
      return {
        ...item,
        label: item.sebab,
        metricValue: item[metricKey],
        cumulativePercent: total > 0 ? (cumulative / total) * 100 : 0
      };
    });
  }, [causeData, paretoData, subGroup, paretoMetric]);

  return (
  <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
    <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-sm xl:col-span-2">
      <div className="mb-4 flex flex-col gap-3">
        <div>
          <h3 className="text-base sm:text-sm font-bold text-neutral-900">Pareto Analisis Penyebab Downtime (Aturan 80/20)</h3>
          <p className="mt-1 text-xs text-neutral-500">Penyebab diurutkan menurun berdasarkan durasi atau frekuensi kejadian.</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          {/* Subgroup Filter: All, Mold, Machine */}
          <div className="grid grid-cols-3 sm:inline-flex rounded-xl bg-neutral-100 p-1 gap-1">
            <button
              type="button"
              onClick={() => setSubGroup('all')}
              className={`min-h-[40px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                subGroup === 'all' ? 'bg-neutral-900 text-[#fdfdff]' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Semua
            </button>
            <button
              type="button"
              onClick={() => setSubGroup('Mold')}
              className={`min-h-[40px] sm:min-h-[34px] rounded-lg px-2 py-1.5 text-xs font-bold transition truncate ${
                subGroup === 'Mold' ? 'bg-[#e71b40] text-white' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              Mold (103x)
            </button>
            <button
              type="button"
              onClick={() => setSubGroup('M/C')}
              className={`min-h-[40px] sm:min-h-[34px] rounded-lg px-2 py-1.5 text-xs font-bold transition truncate ${
                subGroup === 'M/C' ? 'bg-[#e71b40] text-white' : 'text-neutral-600 hover:text-neutral-900'
              }`}
            >
              M/C (26x)
            </button>
          </div>

          <div className="grid grid-cols-2 sm:inline-flex rounded-xl bg-neutral-100 p-1 gap-1">
            <button
              type="button"
              onClick={() => setParetoMetric('duration')}
              className={`min-h-[40px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                paretoMetric === 'duration' ? 'bg-[#e71b40] text-white shadow-sm' : 'text-neutral-600 hover:bg-white'
              }`}
            >
              Durasi (Jam)
            </button>
            <button
              type="button"
              onClick={() => setParetoMetric('frequency')}
              className={`min-h-[40px] sm:min-h-[34px] rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                paretoMetric === 'frequency' ? 'bg-[#e71b40] text-white shadow-sm' : 'text-neutral-600 hover:bg-white'
              }`}
            >
              Frekuensi (Kali)
            </button>
          </div>
        </div>
      </div>

      {causeLoading ? (
        <div className="flex h-[280px] sm:h-[360px] items-center justify-center text-sm text-neutral-400">Memuat analisis penyebab...</div>
      ) : activeParetoData.length === 0 ? (
        <div className="flex h-[280px] sm:h-[360px] items-center justify-center rounded-xl bg-[#fdfdff] text-sm text-neutral-500">
          Tidak ada data downtime pada periode ini.
        </div>
      ) : (
        <>
          <div className="h-[280px] sm:h-[360px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={activeParetoData} margin={{ top: 12, right: 4, left: -8, bottom: 36 }}>
                <CartesianGrid stroke="#e5e7eb" strokeDasharray="3 3" vertical={false} />
                <XAxis
                  dataKey="label"
                  interval="preserveStartEnd"
                  angle={-25}
                  textAnchor="end"
                  height={72}
                  tick={{ fontSize: 10, fill: '#64748b' }}
                  tickFormatter={truncateCauseLabel}
                />
                <YAxis
                  yAxisId="value"
                  width={44}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={value => paretoMetric === 'duration' ? Number(value).toFixed(0) : value}
                  label={{
                    value: paretoMetric === 'duration' ? 'Jam' : 'Kali',
                    angle: -90,
                    position: 'insideLeft',
                    style: { fill: '#64748b', fontSize: 11 }
                  }}
                />
                <YAxis
                  yAxisId="percent"
                  orientation="right"
                  domain={[0, 100]}
                  ticks={[0, 20, 40, 60, 80, 100]}
                  width={40}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  tickFormatter={value => `${value}%`}
                />
                <Tooltip content={<ParetoTooltip />} />
                <ReferenceLine
                  yAxisId="percent"
                  y={80}
                  stroke="#94a3b8"
                  strokeDasharray="6 4"
                  label={{ value: '80%', position: 'insideTopRight', fill: '#64748b', fontSize: 11 }}
                />
                <Bar
                  yAxisId="value"
                  dataKey="metricValue"
                  name={paretoMetric === 'duration' ? 'Durasi (Jam)' : 'Frekuensi (Kali)'}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={56}
                >
                  {activeParetoData.map(item => (
                    <Cell
                      key={`${item.kategori}-${item.sebab}`}
                      fill={item.kategori === 'Unplanned' ? '#e71b40' : '#64748b'}
                    />
                  ))}
                </Bar>
                <Line
                  yAxisId="percent"
                  type="monotone"
                  dataKey="cumulativePercent"
                  name="Kumulatif"
                  stroke="#1e293b"
                  strokeWidth={3}
                  dot={{ r: 4, fill: '#fdfdff', stroke: '#1e293b', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: '#1e293b' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-xs font-semibold text-neutral-600">
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#e71b40]" />Unplanned</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-slate-500" />Planned</span>
            <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 bg-[#1e293b]" />Persentase kumulatif</span>
          </div>
        </>
      )}
    </section>

    <section className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="mb-2">
        <h3 className="text-base sm:text-sm font-bold text-neutral-900">Proporsi Klasifikasi Downtime</h3>
        <p className="mt-1 text-xs text-neutral-500">Berdasarkan total durasi pada periode terpilih.</p>
      </div>
      {causeLoading ? (
        <div className="flex h-[220px] sm:h-[250px] items-center justify-center text-sm text-neutral-400">Memuat proporsi...</div>
      ) : causeData.length === 0 ? (
        <div className="flex h-[220px] sm:h-[250px] items-center justify-center rounded-xl bg-[#fdfdff] text-sm text-neutral-500">
          Belum ada data untuk ditampilkan.
        </div>
      ) : (
        <>
          <div className="relative h-[220px] sm:h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={classificationData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={62}
                  outerRadius={90}
                  paddingAngle={3}
                  stroke="#fdfdff"
                  strokeWidth={3}
                >
                  {classificationData.map(item => (
                    <Cell key={item.name} fill={item.color} />
                  ))}
                </Pie>
                <Tooltip content={<DonutTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[11px] font-bold uppercase tracking-wide text-neutral-500">Total Downtime</span>
              <span className="mt-1 text-xl font-black text-neutral-900">{totalCauseHours.toFixed(1)}</span>
              <span className="text-xs font-semibold text-neutral-500">Jam</span>
            </div>
          </div>
          <div className="mt-2 space-y-3">
            {classificationData.map(item => (
              <div key={item.name} className="flex items-center justify-between gap-3 text-sm sm:text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
                  <span className="font-bold text-neutral-700">{item.name}</span>
                </div>
                <span className="whitespace-nowrap text-right text-neutral-600">
                  <strong className="text-neutral-900">{item.value.toFixed(2)} jam</strong>
                  <span className="ml-1 text-xs">({item.percentage.toFixed(1)}%)</span>
                </span>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  </div>
  );
};

export default DowntimeCauseCharts;
