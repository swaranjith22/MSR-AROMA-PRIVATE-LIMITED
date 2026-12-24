'use client';

import * as React from 'react';
import { Calendar, Filter, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FILTER_OPTIONS } from '@/data/mock-dashboard-data';
import { useErpStore } from '@/store/use-erp-store';
import { DatePreset } from '@/types/erp';
import { formatDateIN } from '@/lib/formatters';

const DATE_PRESET_LABELS: { value: DatePreset; label: string }[] = [
  { value: 'today', label: 'Today (24/12/2026)' },
  { value: 'yesterday', label: 'Yesterday (23/12/2026)' },
  { value: 'this_week', label: 'This week' },
  { value: 'this_month', label: 'This month (Dec 2026)' },
  { value: 'this_quarter', label: 'This quarter (Q3 FY26-27)' },
  { value: 'financial_year', label: 'Financial year (FY 26-27)' },
  { value: 'custom', label: 'Custom date range' },
];

export function DashboardFiltersBar() {
  const filters = useErpStore((s) => s.filters);
  const updateFilters = useErpStore((s) => s.updateFilters);
  const resetFilters = useErpStore((s) => s.resetFilters);
  const [showDimensions, setShowDimensions] = React.useState(false);

  const districts =
    FILTER_OPTIONS.districtsByState[filters.state] ??
    FILTER_OPTIONS.districtsByState['All States'];

  const activeFilterCount = [
    filters.state !== 'All States',
    filters.district !== 'All Districts',
    filters.employee !== 'All Employees',
    filters.dealer !== 'All Dealers',
    filters.product !== 'All Products',
    filters.warehouse !== 'All Warehouses',
    filters.datePreset !== 'this_month',
  ].filter(Boolean).length;

  return (
    <div className="rounded-lg border bg-card p-3 shadow-subtle space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Preset */}
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
            <Select
              value={filters.datePreset}
              onValueChange={(v) => updateFilters({ datePreset: v as DatePreset })}
            >
              <SelectTrigger className="w-[195px]" aria-label="Date range selector">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DATE_PRESET_LABELS.map((p) => (
                  <SelectItem key={p.value} value={p.value}>
                    {p.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {filters.datePreset === 'custom' && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Input
                type="date"
                value={filters.customFrom}
                onChange={(e) => updateFilters({ customFrom: e.target.value })}
                aria-label="Custom start date"
                className="h-8 w-[136px] text-xs"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <Input
                type="date"
                value={filters.customTo}
                onChange={(e) => updateFilters({ customTo: e.target.value })}
                aria-label="Custom end date"
                className="h-8 w-[136px] text-xs"
              />
              <span className="text-[11px] text-muted-foreground tabular-nums">
                ({formatDateIN(filters.customFrom)} – {formatDateIN(filters.customTo)})
              </span>
            </div>
          )}

          {/* Quick State Filter */}
          <Select
            value={filters.state}
            onValueChange={(v) => updateFilters({ state: v })}
          >
            <SelectTrigger className="w-[140px]" aria-label="Filter by state">
              <SelectValue placeholder="State" />
            </SelectTrigger>
            <SelectContent>
              {FILTER_OPTIONS.states.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Quick Product Filter */}
          <Select
            value={filters.product}
            onValueChange={(v) => updateFilters({ product: v })}
          >
            <SelectTrigger className="w-[150px]" aria-label="Filter by product">
              <SelectValue placeholder="Product" />
            </SelectTrigger>
            <SelectContent>
              {FILTER_OPTIONS.products.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={() => setShowDimensions((v) => !v)}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>More Filters</span>
            {activeFilterCount > 0 && (
              <span className="rounded bg-primary px-1.5 py-0.2 text-[10px] font-semibold text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </Button>

          {activeFilterCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs text-muted-foreground"
              onClick={resetFilters}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </div>
      </div>

      {/* Expandable Additional Dimension Filters */}
      {showDimensions && (
        <div className="grid gap-2.5 border-t pt-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1">
            <span className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              <Filter className="h-3 w-3" /> District
            </span>
            <Select
              value={filters.district}
              onValueChange={(v) => updateFilters({ district: v })}
            >
              <SelectTrigger aria-label="Filter by district">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {districts.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Employee
            </span>
            <Select
              value={filters.employee}
              onValueChange={(v) => updateFilters({ employee: v })}
            >
              <SelectTrigger aria-label="Filter by employee">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FILTER_OPTIONS.employees.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Dealer / Distributor
            </span>
            <Select
              value={filters.dealer}
              onValueChange={(v) => updateFilters({ dealer: v })}
            >
              <SelectTrigger aria-label="Filter by dealer">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FILTER_OPTIONS.dealers.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Warehouse
            </span>
            <Select
              value={filters.warehouse}
              onValueChange={(v) => updateFilters({ warehouse: v })}
            >
              <SelectTrigger aria-label="Filter by warehouse">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FILTER_OPTIONS.warehouses.map((w) => (
                  <SelectItem key={w} value={w}>
                    {w}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}
