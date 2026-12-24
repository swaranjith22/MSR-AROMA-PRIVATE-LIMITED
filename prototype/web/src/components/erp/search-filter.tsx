'use client';

import * as React from 'react';
import { Calendar, Filter, RotateCcw, Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { formatDateIN } from '@/lib/formatters';
import { cn } from '@/lib/utils';

export function SearchInput({
  value,
  onChange,
  placeholder = 'Search records...',
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn('relative flex-1 min-w-[200px]', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="pl-9 pr-8"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export interface FilterOption {
  label: string;
  value: string;
}

export interface FilterConfig {
  id: string;
  label: string;
  value: string;
  options: FilterOption[];
  onChange: (value: string) => void;
}

export interface DateRangeValue {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
  label: string;
}

const DATE_PRESETS: DateRangeValue[] = [
  { label: 'Dec 2026 (Current Month)', from: '2026-12-01', to: '2026-12-31' },
  { label: 'Q3 FY 2026-27 (Oct–Dec)', from: '2026-10-01', to: '2026-12-31' },
  { label: 'Last 7 Days', from: '2026-12-18', to: '2026-12-24' },
  { label: 'FY 2026-27 YTD', from: '2026-04-01', to: '2026-12-24' },
];

export function DateRangePicker({
  value,
  onChange,
}: {
  value: DateRangeValue;
  onChange: (val: DateRangeValue) => void;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="h-9 gap-2 font-normal">
          <Calendar className="h-4 w-4 text-primary" />
          <span className="hidden sm:inline">{value.label}:</span>
          <span className="font-mono text-xs tabular-nums">
            {formatDateIN(value.from)} – {formatDateIN(value.to)}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Quick Periods (Indian FY)
          </p>
          <div className="mt-2 grid gap-1.5">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  onChange(preset);
                  setOpen(false);
                }}
                className={cn(
                  'flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-secondary',
                  value.label === preset.label && 'bg-forest-50 font-semibold text-primary'
                )}
              >
                <span>{preset.label}</span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {formatDateIN(preset.from)}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="border-t pt-3">
          <p className="mb-2 text-xs font-semibold text-foreground">Custom Range (DD/MM/YYYY)</p>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label htmlFor="dr-from">From</Label>
              <Input
                id="dr-from"
                type="date"
                value={value.from}
                onChange={(e) =>
                  onChange({ ...value, label: 'Custom Range', from: e.target.value })
                }
                className="h-8 text-xs"
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="dr-to">To</Label>
              <Input
                id="dr-to"
                type="date"
                value={value.to}
                onChange={(e) =>
                  onChange({ ...value, label: 'Custom Range', to: e.target.value })
                }
                className="h-8 text-xs"
              />
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function FilterBar({
  search,
  onSearchChange,
  searchPlaceholder,
  filters = [],
  dateRange,
  onDateRangeChange,
  onReset,
  actions,
}: {
  search: string;
  onSearchChange: (val: string) => void;
  searchPlaceholder?: string;
  filters?: FilterConfig[];
  dateRange?: DateRangeValue;
  onDateRangeChange?: (val: DateRangeValue) => void;
  onReset?: () => void;
  actions?: React.ReactNode;
}) {
  const hasActiveFilters =
    Boolean(search) || filters.some((f) => f.value !== 'all');

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border bg-white p-3 shadow-sm">
      <div className="flex flex-1 flex-wrap items-center gap-2">
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder={searchPlaceholder}
          className="max-w-xs"
        />
        {filters.map((filter) => (
          <Select key={filter.id} value={filter.value} onValueChange={filter.onChange}>
            <SelectTrigger className="h-9 w-[165px]" aria-label={filter.label}>
              <div className="flex items-center gap-1.5 truncate">
                <Filter className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <SelectValue placeholder={filter.label} />
              </div>
            </SelectTrigger>
            <SelectContent>
              {filter.options.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
        {dateRange && onDateRangeChange && (
          <DateRangePicker value={dateRange} onChange={onDateRangeChange} />
        )}
        {hasActiveFilters && onReset && (
          <Button variant="ghost" size="sm" onClick={onReset} className="text-muted-foreground">
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </Button>
        )}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}
