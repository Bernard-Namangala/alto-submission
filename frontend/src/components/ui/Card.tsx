import React from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  glow?: boolean;
}

export function Card({ children, className, glow, ...props }: CardProps) {
  return (
    <div
      className={cn(
        'bg-slate border border-white/5 rounded-xl p-6 transition-all duration-200',
        glow && 'hover:card-glow hover:border-electric-blue/20',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
