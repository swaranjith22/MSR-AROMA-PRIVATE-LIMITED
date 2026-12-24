'use client';

import * as React from 'react';
import { formatINR, formatINRCompact } from '@/lib/formatters';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

interface CurrencyDisplayProps {
  amount: number;
  compact?: boolean;
  className?: string;
  labelPrefix?: string;
}

export function CurrencyDisplay({
  amount,
  compact = true,
  className,
  labelPrefix,
}: CurrencyDisplayProps) {
  const displayValue = compact ? formatINRCompact(amount) : formatINR(amount);
  const fullValue = formatINR(amount);
  const needsTooltip = compact && Math.abs(amount) >= 100_000;

  if (!needsTooltip) {
    return (
      <span className={cn('tabular-nums', className)}>
        {labelPrefix ? `${labelPrefix} ` : ''}
        {fullValue}
      </span>
    );
  }

  return (
    <Tooltip delayDuration={150}>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className={cn(
            'tabular-nums cursor-help decoration-dotted underline-offset-2 hover:underline',
            className
          )}
        >
          {labelPrefix ? `${labelPrefix} ` : ''}
          {displayValue}
        </span>
      </TooltipTrigger>
      <TooltipContent className="tabular-nums font-medium">
        Exact value: {fullValue}
      </TooltipContent>
    </Tooltip>
  );
}
