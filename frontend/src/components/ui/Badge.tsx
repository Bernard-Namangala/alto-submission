import React from 'react';
import { cn } from '@/lib/utils';

const statusColors = {
  PAID: 'bg-success/10 text-success border-success/30',
  OPEN: 'bg-info/10 text-info border-info/30',
  OVERDUE: 'bg-warning/10 text-warning border-warning/30',
  CANCELLED: 'bg-error/10 text-error border-error/30',
  DRAFT: 'bg-gray-600/10 text-gray-400 border-gray-600/30',
  UNPAID: 'bg-cyan/10 text-cyan border-cyan/30',
} as const;

interface BadgeProps {
  status: keyof typeof statusColors;
  className?: string;
}

export function Badge({ status, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border font-mono',
        statusColors[status],
        className
      )}
    >
      {status}
    </span>
  );
}
