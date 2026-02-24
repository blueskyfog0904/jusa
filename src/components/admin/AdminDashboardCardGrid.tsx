import React from 'react';
import Link from 'next/link';
import { ChevronRight, type LucideIcon } from 'lucide-react';

export type AdminCardItem = {
    href: string;
    label: string;
    description: string;
    icon: LucideIcon;
    count: number;
    loading: boolean;
};

interface AdminDashboardCardGridProps {
    items: AdminCardItem[];
}

export default function AdminDashboardCardGrid({ items }: AdminDashboardCardGridProps) {
    return (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-2">
            {items.map((item) => {
                const Icon = item.icon;

                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        className="eastern-card group flex min-h-[140px] flex-col justify-between gap-4 p-5 transition-colors hover:border-amber-500/50"
                    >
                        <div className="flex items-start gap-3">
                            <div className="rounded-lg bg-amber-500/10 p-2.5">
                                <Icon size={20} className="text-amber-400" />
                            </div>
                            <div className="space-y-1">
                                <h3 className="font-semibold text-white transition-colors group-hover:text-amber-300">
                                    {item.label}
                                </h3>
                                <p className="text-sm leading-5 text-gray-400">{item.description}</p>
                            </div>
                        </div>
                        <div className="flex items-center justify-between border-t border-gray-800/70 pt-3">
                            <span className="text-xs uppercase tracking-wide text-gray-500">설정 수</span>
                            <div className="flex items-center gap-2 text-amber-400">
                                <span className="text-lg font-semibold">{item.loading ? '...' : item.count}</span>
                                <ChevronRight size={18} className="text-gray-600 transition-colors group-hover:text-amber-400" />
                            </div>
                        </div>
                    </Link>
                );
            })}
        </section>
    );
}
