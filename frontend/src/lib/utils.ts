import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

/**
 * Formats a regular number as currency (for already human-readable amounts)
 */
export function formatCurrency(amount: string | number, token: string = 'USD') {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return `0.00 ${token}`;
    return `${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${token}`;
}

/**
 * Converts wei (10^18) to a readable USD amount
 * Use this for blockchain amounts stored in wei
 */
export function formatWeiToUsd(weiAmount: string | number | bigint): number {
    let num: number;
    if (typeof weiAmount === 'bigint') {
        num = Number(weiAmount);
    } else if (typeof weiAmount === 'string') {
        num = parseFloat(weiAmount);
    } else {
        num = weiAmount;
    }
    if (isNaN(num) || num === 0) return 0;
    // Convert from wei (10^18) to readable amount
    return num / 1e18;
}

/**
 * Formats a wei amount directly to a USD currency string
 */
export function formatWeiAsCurrency(weiAmount: string | number | bigint, token: string = 'USD'): string {
    const readable = formatWeiToUsd(weiAmount);
    return formatCurrency(readable, token);
}

export function formatDate(date: string | Date) {
    return new Date(date).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

export function getRelativeTime(date: string | Date) {
    const now = new Date();
    const target = new Date(date);
    const diffInDays = Math.floor((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (diffInDays < 0) return `${Math.abs(diffInDays)} days ago`;
    if (diffInDays === 0) return 'Today';
    if (diffInDays === 1) return 'Tomorrow';
    return `in ${diffInDays} days`;
}

export function shortenAddress(address: string | undefined | null) {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}
