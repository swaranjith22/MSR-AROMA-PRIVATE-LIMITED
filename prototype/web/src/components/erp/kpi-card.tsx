'use client';

import * as React from 'react';
import Link from 'next/link';
import { ArrowUpRight, TrendingDown, TrendingUp } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

export interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  delta?: string;
  deltaTone?: 'positive' | 'negative' | 'neutral';
  icon?: React.ReactNode;
  accent?: 'green' | 'spice' | 'neutral';
  href?: string;
  onClick?: () => void;
}

export function KpiCard({
  title,
  value,
  subtitle,
  delta,
  deltaTone = 'positive',
  icon,
  accent = 'neutral',
  href,
  onClick,
}: KpiCardProps) {
  const content = (
    <Card
      className={cn(
        'group relative flex flex-col justify-between p-5 transition-all hover:shadow-md',
        accent === 'green' && 'border-forest-100 bg-gradient-to-br from-white to-forest-50/50',
        accent === 'spice' && 'border-orange-200/80 bg-gradient-to-br from-white to-spice-50/60',
        (href || onClick) && 'cursor-pointer'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            {title}
          </p>
          <p className="text-2xl font-bold tracking-tight text-foreground tabular-nums">
            {value}
          </p>
        </div>
        {icon && (
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border',
              accent === 'spice'
                ? 'border-orange-200 bg-spice-50 text-spice-600'
                : 'border-forest-100 bg-forest-50 text-primary'
            )}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          {delta && (
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold',
                deltaTone === 'positive' && 'bg-emerald-50 text-emerald-700',
                deltaTone === 'negative' && 'bg-red-50 text-red-700',
                deltaTone === 'neutral' && 'bg-secondary text-muted-foreground'
              )}
            >
              {deltaTone === 'positive' && <TrendingUp className="h-3 w-3" />}
              {deltaTone === 'negative' && <TrendingDown className="h-3 w-3" />}
              {delta}
            </span>
          )}
          {subtitle && <span className="text-muted-foreground">{subtitle}</span>}
        </div>
        {(href || onClick) && (
          <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" />
        )}
      </div>
    </Card>
  );

  if (href) {
    return (
      <Link href={href} className="block focus:outline-none focus:ring-2 focus:ring-ring rounded-xl">
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className="block w-full text-left focus:outline-none focus:ring-2 focus:ring-ring rounded-xl">
        {content}
      </button>
    );
  }
  return content;
}
