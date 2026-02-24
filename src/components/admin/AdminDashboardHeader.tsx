import React from 'react';

interface AdminDashboardHeaderProps {
    title: string;
    subtitle: string;
    action?: React.ReactNode;
}

export default function AdminDashboardHeader({ title, subtitle, action }: AdminDashboardHeaderProps) {
    return (
        <section className="eastern-card p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <h2 className="text-2xl font-bold gold-text">{title}</h2>
                    <p className="text-sm text-gray-400">{subtitle}</p>
                </div>
                {action ? <div className="shrink-0">{action}</div> : null}
            </div>
        </section>
    );
}
