'use client';

import * as React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINRCompact, formatNumberIN } from '@/lib/formatters';

export function RevenueTrendChart({
  data,
}: {
  data: { label: string; sales: number; collections: number }[];
}) {
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="msrGreenFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#14532D" stopOpacity={0.26} />
              <stop offset="95%" stopColor="#14532D" stopOpacity={0.0} />
            </linearGradient>
            <linearGradient id="msrSpiceFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#EA580C" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#EA580C" stopOpacity={0.0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              formatINRCompact(value),
              name === 'sales' ? 'Net Sales (Demo)' : 'Approved Collections (Demo)',
            ]}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Area
            type="monotone"
            dataKey="sales"
            name="Net Sales"
            stroke="#14532D"
            strokeWidth={2.5}
            fill="url(#msrGreenFill)"
          />
          <Area
            type="monotone"
            dataKey="collections"
            name="Collections"
            stroke="#EA580C"
            strokeWidth={2}
            fill="url(#msrSpiceFill)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SalesVsPurchasesChart({
  data,
  onSelectPoint,
}: {
  data: { month: string; revenue: number; purchases: number }[];
  onSelectPoint?: (month: string) => void;
}) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
          onClick={(state) => {
            if (onSelectPoint && state?.activeLabel) {
              onSelectPoint(String(state.activeLabel));
            }
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatINRCompact(value), name]}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Bar dataKey="revenue" name="Sales Revenue" fill="#14532D" radius={[5, 5, 0, 0]} barSize={18} />
          <Bar dataKey="purchases" name="Raw & Pack Purchases" fill="#EA580C" radius={[5, 5, 0, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MonthlyRevenueChart({
  data,
  onSelectPoint,
}: {
  data: { month: string; revenue: number; collections: number }[];
  onSelectPoint?: (month: string) => void;
}) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
          onClick={(state) => {
            if (onSelectPoint && state?.activeLabel) {
              onSelectPoint(String(state.activeLabel));
            }
          }}
        >
          <defs>
            <linearGradient id="msrMonthlyRev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#14532D" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#14532D" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatINRCompact(value), name]}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Area
            type="monotone"
            dataKey="revenue"
            name="Monthly Revenue"
            stroke="#14532D"
            strokeWidth={2.5}
            fill="url(#msrMonthlyRev)"
          />
          <Area
            type="monotone"
            dataKey="collections"
            name="Approved Collections"
            stroke="#EA580C"
            strokeWidth={2}
            fillOpacity={0}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProfitAndLossChart({
  data,
  onSelectPoint,
}: {
  data: { month: string; grossProfit: number; expenses: number; netProfit: number }[];
  onSelectPoint?: (month: string) => void;
}) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
          onClick={(state) => {
            if (onSelectPoint && state?.activeLabel) {
              onSelectPoint(String(state.activeLabel));
            }
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            width={52}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatINRCompact(value), name]}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Bar dataKey="grossProfit" name="Gross Profit" fill="#166534" radius={[4, 4, 0, 0]} barSize={16} />
          <Bar dataKey="expenses" name="Operating Expenses" fill="#FDBA74" radius={[4, 4, 0, 0]} barSize={16} />
          <Line
            type="monotone"
            dataKey="netProfit"
            name="Net Profit"
            stroke="#EA580C"
            strokeWidth={2.5}
            dot={{ r: 3.5, fill: '#EA580C' }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function TopProductsChart({
  data,
  onSelectSku,
}: {
  data: { sku: string; name: string; revenue: number; units: number; marginPct: number }[];
  onSelectSku?: (skuName: string) => void;
}) {
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={data}
          margin={{ top: 6, right: 16, left: 10, bottom: 6 }}
          onClick={(state) => {
            if (onSelectSku && state?.activeLabel) {
              onSelectSku(String(state.activeLabel));
            }
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis
            type="number"
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="name"
            width={145}
            tick={{ fontSize: 11, fill: '#334155' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value: number, _name: string, props: { payload?: { units?: number; marginPct?: number } }) => [
              `${formatINRCompact(value)} (${formatNumberIN(props?.payload?.units ?? 0)} units · ${props?.payload?.marginPct ?? 0}% GM)`,
              'Sales Revenue',
            ]}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Bar dataKey="revenue" fill="#14532D" radius={[0, 6, 6, 0]} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function EmployeePerformanceChart({
  data,
  onSelectEmployee,
}: {
  data: { name: string; target: number; achieved: number; collections: number }[];
  onSelectEmployee?: (name: string) => void;
}) {
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
          onClick={(state) => {
            if (onSelectEmployee && state?.activeLabel) {
              onSelectEmployee(String(state.activeLabel));
            }
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            width={50}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatINRCompact(value), name]}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Bar dataKey="achieved" name="Achieved Sales" fill="#14532D" radius={[5, 5, 0, 0]} barSize={18} />
          <Bar dataKey="target" name="Monthly Target" fill="#CBD5E1" radius={[5, 5, 0, 0]} barSize={18} />
          <Bar dataKey="collections" name="Collections" fill="#EA580C" radius={[5, 5, 0, 0]} barSize={18} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributorPerformanceChart({
  data,
  onSelectDistributor,
}: {
  data: { name: string; revenue: number; target: number; outstanding: number }[];
  onSelectDistributor?: (name: string) => void;
}) {
  return (
    <div className="h-[250px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
          onClick={(state) => {
            if (onSelectDistributor && state?.activeLabel) {
              onSelectDistributor(String(state.activeLabel));
            }
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            width={50}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatINRCompact(value), name]}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Legend wrapperStyle={{ fontSize: '11px' }} />
          <Bar dataKey="revenue" name="Monthly Lift" fill="#14532D" radius={[5, 5, 0, 0]} barSize={20} />
          <Bar dataKey="outstanding" name="Outstanding" fill="#EA580C" radius={[5, 5, 0, 0]} barSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChannelBarChart({
  data,
}: {
  data: { channel: string; revenue: number; target: number }[];
}) {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="channel" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
          <YAxis
            tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
            tick={{ fontSize: 11, fill: '#64748B' }}
            axisLine={false}
            tickLine={false}
            width={50}
          />
          <Tooltip
            formatter={(value: number, name: string) => [
              formatINRCompact(value),
              name === 'revenue' ? 'Actual Sales' : 'Monthly Target',
            ]}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
          <Bar dataKey="revenue" fill="#14532D" radius={[6, 6, 0, 0]} barSize={28} />
          <Bar dataKey="target" fill="#FDBA74" radius={[6, 6, 0, 0]} barSize={28} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StockMixDonutChart({
  data,
  onSelectCategory,
}: {
  data: { name: string; value: number; color: string }[];
  onSelectCategory?: (name: string) => void;
}) {
  return (
    <div className="h-[220px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            cx="50%"
            cy="50%"
            innerRadius={54}
            outerRadius={84}
            paddingAngle={3}
            onClick={(entry) => {
              if (onSelectCategory && entry?.name) {
                onSelectCategory(String(entry.name));
              }
            }}
          >
            {data.map((entry) => (
              <Cell key={entry.name} fill={entry.color} className="cursor-pointer" />
            ))}
          </Pie>
          <Tooltip
            formatter={(value: number) => [formatINRCompact(value), 'Valuation (Demo)']}
            contentStyle={{ borderRadius: '10px', borderColor: '#E2E8F0', fontSize: '12px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
