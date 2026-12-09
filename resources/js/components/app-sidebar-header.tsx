import { usePage } from '@inertiajs/react';
import {
    ExternalLink,
    Globe,
    Moon,
    Sun,
    Search,
    Menu,
    Command,
} from 'lucide-react';
import React, { useState, useSyncExternalStore } from 'react';
import { CommandPalette } from '@/components/admin/command-palette';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { useSidebar } from '@/components/ui/sidebar';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useAppearance } from '@/hooks/use-appearance';
import { resolvePublicWebUrl } from '@/lib/utils';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

const emptySubscribe = () => () => {};

export function AppSidebarHeader({
    breadcrumbs = [],
}: {
    breadcrumbs?: BreadcrumbItemType[];
}) {
    const { mainWebUrl } = usePage<{ mainWebUrl?: string }>().props;
    const { resolvedAppearance, updateAppearance } = useAppearance();
    const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
    const [commandOpen, setCommandOpen] = useState(false);
    const { toggleSidebar } = useSidebar();
    const publicWebUrl = resolvePublicWebUrl(mainWebUrl);

    // Ensure SSR and initial client hydration match identically by deferring client-only checks until mounted
    const isDark = mounted ? resolvedAppearance === 'dark' : false;
    const isMac = mounted && typeof navigator !== 'undefined'
        ? /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent)
        : false;
    const shortcutLabel = isMac ? '⌘K' : 'Ctrl+K';

    const toggleTheme = () => {
        updateAppearance(isDark ? 'light' : 'dark');
    };

    return (
        <>
            <div className="sticky top-0 z-40 w-full pt-2.5 pb-2 px-3 sm:px-6 lg:px-8 bg-[#F6F8FC]/80 dark:bg-[#0B1120]/80 backdrop-blur-md transition-colors">
                <header className="relative rounded-2xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-slate-200/90 dark:border-white/[0.08] shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_40px_-8px_rgba(0,0,0,0.55)] transition-all duration-300">
                    {/* Subtle Luxury Specular Top Highlight */}
                    <div className="pointer-events-none absolute inset-x-6 top-0 h-[1px] bg-gradient-to-r from-transparent via-violet-500/30 dark:via-cyan-400/30 to-transparent" />

                    {/* Inner Header Surface */}
                    <div className="w-full px-3 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between gap-2.5 sm:gap-4">
                        {/* Left: Clean Menu / Sidebar Toggle & Clipped Breadcrumbs Trail */}
                        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 overflow-hidden">
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        onClick={toggleSidebar}
                                        className="size-8.5 sm:size-9 rounded-xl border border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-slate-950/70 hover:bg-slate-50 dark:hover:bg-slate-800 hover:border-violet-500/40 text-slate-700 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 flex items-center justify-center transition-all duration-200 shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer shrink-0"
                                        aria-label="Toggle Sidebar"
                                    >
                                        <Menu className="size-4 sm:size-4.5" />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="text-xs">
                                    <span>Toggle Sidebar ({isMac ? '⌘B' : 'Ctrl+B'})</span>
                                </TooltipContent>
                            </Tooltip>

                            <div className="h-4.5 w-px bg-slate-200/80 dark:bg-slate-800 hidden sm:block shrink-0" />

                            {/* Responsive Breadcrumbs Trail */}
                            <div className="min-w-0 flex-1 overflow-hidden">
                                <Breadcrumbs breadcrumbs={breadcrumbs} />
                            </div>
                        </div>

                        {/* Right: Studio Action Hub (Command Palette, Theme Switch, Live Public Web) */}
                        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                            {/* Command Palette Search - Desktop Bar */}
                            <div className="hidden xl:flex items-center w-52 2xl:w-64">
                                <button
                                    type="button"
                                    onClick={() => setCommandOpen(true)}
                                    className="w-full flex items-center justify-between px-3 py-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 dark:border-white/[0.08] dark:bg-slate-950/50 hover:bg-white dark:hover:bg-slate-900/90 hover:border-violet-500/40 text-xs text-slate-500 dark:text-slate-400 transition-all duration-200 shadow-2xs group cursor-pointer"
                                    aria-label={`Cari fitur & aksi (${shortcutLabel})`}
                                >
                                    <div className="flex items-center gap-2 truncate">
                                        <Search className="size-3.5 text-slate-400 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors shrink-0" />
                                        <span className="truncate">Cari fitur & aksi...</span>
                                    </div>
                                    <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 shadow-2xs shrink-0 ml-1.5">
                                        {isMac ? (
                                            <>
                                                <Command className="size-2.5" />K
                                            </>
                                        ) : (
                                            <span>Ctrl+K</span>
                                        )}
                                    </kbd>
                                </button>
                            </div>

                            {/* Compact Search Trigger (screens < xl) */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        onClick={() => setCommandOpen(true)}
                                        className="xl:hidden size-8.5 sm:size-9 rounded-xl border border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-slate-950/70 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 flex items-center justify-center transition-all shadow-2xs cursor-pointer shrink-0"
                                        aria-label={`Buka Command Palette (${shortcutLabel})`}
                                    >
                                        <Search className="size-3.5 sm:size-4" />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="text-xs">
                                    <span>Cari Fitur ({shortcutLabel})</span>
                                </TooltipContent>
                            </Tooltip>

                            {/* ========================================================
                                INTERACTIVE SLIDING CAPSULE THEME TOGGLE SWITCH
                                ======================================================== */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        suppressHydrationWarning
                                        onClick={toggleTheme}
                                        className={`relative h-8.5 sm:h-9 w-15 sm:w-16 rounded-full p-1 cursor-pointer transition-all duration-300 border flex items-center justify-between select-none shrink-0 group ${
                                            isDark
                                                ? 'bg-slate-950/80 border-indigo-500/30 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] hover:border-indigo-400/50'
                                                : 'bg-amber-50/80 border-amber-300/70 shadow-[inset_0_2px_4px_rgba(245,158,11,0.08)] hover:border-amber-400/80'
                                        }`}
                                        aria-label="Toggle tema gelap/terang"
                                    >
                                        {/* Background Track Icons */}
                                        <div className="w-full flex items-center justify-between px-1.5 pointer-events-none select-none">
                                            <Sun
                                                size={12}
                                                className={`transition-all duration-300 ${
                                                    !isDark
                                                        ? 'text-amber-500 opacity-100 scale-105'
                                                        : 'text-slate-500 opacity-35 scale-90'
                                                }`}
                                            />
                                            <Moon
                                                size={11}
                                                className={`transition-all duration-300 ${
                                                    isDark
                                                        ? 'text-indigo-400 opacity-100 scale-105'
                                                        : 'text-slate-400 opacity-35 scale-90'
                                                }`}
                                            />
                                        </div>

                                        {/* Sliding Glowing Knob */}
                                        <span
                                            suppressHydrationWarning
                                            className={`absolute top-1 sm:top-1 size-6.5 rounded-full flex items-center justify-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] shadow-md ${
                                                isDark
                                                    ? 'translate-x-6.5 sm:translate-x-7.5 bg-gradient-to-tr from-violet-600 to-indigo-500 text-white shadow-indigo-500/30 ring-1 ring-indigo-400/30'
                                                    : 'translate-x-0 bg-gradient-to-tr from-amber-400 via-amber-300 to-yellow-200 text-amber-950 shadow-amber-500/25 ring-1 ring-amber-300/80'
                                            }`}
                                        >
                                            {isDark ? (
                                                <Moon size={11} className="rotate-0 group-hover:-rotate-12 transition-transform duration-200" />
                                            ) : (
                                                <Sun size={12} className="rotate-0 group-hover:rotate-45 transition-transform duration-200" />
                                            )}
                                        </span>
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="text-xs">
                                    <span>{isDark ? 'Beralih ke Mode Terang (Light Mode)' : 'Beralih ke Mode Gelap (Dark Mode)'}</span>
                                </TooltipContent>
                            </Tooltip>

                            {/* ========================================================
                                QUICK ACCESS FEATURE 2: LIVE PUBLIC WEB PORTAL LAUNCHER
                                ======================================================== */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <a
                                        href={publicWebUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="h-8.5 sm:h-9 gap-1.5 sm:gap-2 rounded-xl border border-slate-200/90 dark:border-white/10 bg-slate-50/80 dark:bg-slate-950/60 hover:bg-white dark:hover:bg-slate-900 hover:border-violet-500/40 text-xs font-bold text-slate-700 dark:text-slate-200 transition-all duration-200 shadow-2xs hover:shadow-xs px-2.5 sm:px-3 inline-flex items-center group cursor-pointer active:scale-[0.98] shrink-0"
                                    >
                                        {/* Glowing Live Signal indicator */}
                                        <span className="relative flex size-2 shrink-0">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full size-2 bg-emerald-500"></span>
                                        </span>
                                        <Globe className="size-3.5 text-violet-600 dark:text-violet-400 group-hover:rotate-45 transition-transform duration-300 shrink-0" />
                                        <span className="hidden sm:inline font-semibold">Web Publik</span>
                                        <ExternalLink className="size-3 text-slate-400 group-hover:text-violet-600 dark:group-hover:text-violet-400 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all hidden sm:inline shrink-0" />
                                    </a>
                                </TooltipTrigger>
                                <TooltipContent side="bottom" className="rounded-xl border border-slate-200 dark:border-slate-800 shadow-lg text-xs py-1.5 px-3">
                                    <div className="font-bold flex items-center gap-1.5">
                                        <Globe className="size-3 text-emerald-500" />
                                        <span>Web Portofolio Publik</span>
                                    </div>
                                    <p className="text-[11px] text-slate-400 mt-0.5">Buka portal live di tab baru (klien & publik)</p>
                                </TooltipContent>
                            </Tooltip>
                        </div>
                    </div>
                </header>
            </div>

            {/* Global Command Palette Modal */}
            <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
        </>
    );
}
