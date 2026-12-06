import type { ReactNode } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { cn } from '../../utils/cn';

const AXIS = '#8A8CA1';
const GRID = 'rgba(138, 140, 161, 0.18)';

const tooltipStyle = {
  background: 'rgb(var(--surface))',
  border: '1px solid rgb(var(--line))',
  borderRadius: 14,
  fontSize: 12,
  color: 'rgb(var(--ink))',
  boxShadow: '0 10px 30px -12px rgba(15,16,25,0.35)',
};

interface ChartFrameProps {
  title: string;
  description?: string;
  action?: ReactNode;
  height?: string;
  children: ReactNode;
}

export function ChartFrame({ title, description, action, height = 'h-56', children }: ChartFrameProps) {
  return (
    <section className="rounded-3xl bg-surface p-4 shadow-soft ring-1 ring-line/60">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-extrabold">{title}</h2>
          {description && <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{description}</p>}
        </div>
        {action}
      </div>
      <div className={cn('w-full', height)}>{children}</div>
    </section>
  );
}

export interface SeriesPoint {
  date: string;
  value: number;
}

interface TrendChartProps {
  points: SeriesPoint[];
  color: string;
  unit?: string;
  goal?: number;
}

function shortDate(value: string): string {
  const [, month, day] = value.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${Number(day)} ${months[Number(month) - 1] ?? ''}`;
}

export function TrendChart({ points, color, unit, goal }: TrendChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={shortDate}
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          minTickGap={38}
        />
        <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} width={38} />
        <Tooltip
          contentStyle={tooltipStyle}
          labelFormatter={(label) => shortDate(String(label))}
          formatter={(value) => [`${value}${unit ? ` ${unit}` : ''}`, 'Value']}
        />
        {goal ? <ReferenceLine y={goal} stroke={color} strokeDasharray="4 4" strokeOpacity={0.55} /> : null}
        <Line
          type="monotone"
          dataKey="value"
          stroke={color}
          strokeWidth={2.4}
          dot={points.length < 70 ? { r: 2.5, fill: color, strokeWidth: 0 } : false}
          activeDot={{ r: 4 }}
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export interface Slice {
  name: string;
  value: number;
  color: string;
}

export function DistributionBar({ data, unit }: { data: Slice[]; unit?: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="name" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
        <YAxis allowDecimals={false} tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} width={34} />
        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [`${value}${unit ? ` ${unit}` : ''}`, 'Days']} />
        <Bar dataKey="value" radius={[8, 8, 4, 4]} isAnimationActive={false}>
          {data.map((item) => (
            <Cell key={item.name} fill={item.color} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function DonutChart({ data, centerLabel, centerValue }: { data: Slice[]; centerLabel?: string; centerValue?: string }) {
  return (
    <div className="relative h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [`${value} days`, String(name)]} />
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius="56%"
            outerRadius="82%"
            paddingAngle={2}
            strokeWidth={0}
            isAnimationActive={false}
          >
            {data.map((item) => (
              <Cell key={item.name} fill={item.color} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
      {(centerValue || centerLabel) && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-extrabold tabular-nums">{centerValue}</span>
          <span className="text-[10px] font-bold uppercase tracking-wide text-muted">{centerLabel}</span>
        </div>
      )}
    </div>
  );
}

export interface PeriodPoint {
  label: string;
  value: number | null;
  count: number;
}

export function PeriodBars({ data, color, unit }: { data: PeriodPoint[]; color: string; unit?: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis dataKey="label" tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} interval={0} />
        <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} width={34} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(value) => [`${value}${unit ? ` ${unit}` : ''}`, 'Average']}
          labelFormatter={(label) => String(label)}
        />
        <Bar dataKey="value" fill={color} radius={[7, 7, 3, 3]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export interface CompareDatum {
  date: string;
  a: number;
  b: number;
}

interface CompareChartProps {
  data: CompareDatum[];
  nameA: string;
  nameB: string;
  colorA: string;
  colorB: string;
}

export function CompareChart({ data, nameA, nameB, colorA, colorB }: CompareChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
        <CartesianGrid stroke={GRID} vertical={false} />
        <XAxis
          dataKey="date"
          tickFormatter={shortDate}
          tick={{ fill: AXIS, fontSize: 10 }}
          axisLine={false}
          tickLine={false}
          minTickGap={42}
        />
        <YAxis tick={{ fill: AXIS, fontSize: 10 }} axisLine={false} tickLine={false} width={38} />
        <Tooltip contentStyle={tooltipStyle} labelFormatter={(label) => shortDate(String(label))} />
        <Line type="monotone" dataKey="a" name={nameA} stroke={colorA} strokeWidth={2.3} dot={false} isAnimationActive={false} />
        <Line type="monotone" dataKey="b" name={nameB} stroke={colorB} strokeWidth={2.3} dot={false} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}

export interface CompareLegendItem {
  name: string;
  color: string;
}

export function CompareLegend({ items }: { items: CompareLegendItem[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {items.map((item) => (
        <span key={item.name} className="inline-flex items-center gap-1.5 text-[11px] font-bold text-muted">
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
          {item.name}
        </span>
      ))}
    </div>
  );
}
