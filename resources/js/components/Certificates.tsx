import {
    Award,
    CheckCircle,
    ChevronDown,
    ChevronUp,
    Clock,
    ExternalLink,
    Eye,
    GraduationCap,
    ShieldCheck,
    Sparkles,
    Trophy,
} from 'lucide-react';
import { useState } from 'react';
import CertificatePreviewModal from './CertificatePreviewModal';

interface CertificateItem {
    id: number;
    title: string;
    category: string;
    issuer: string;
    credential_id?: string;
    date: string;
    duration: string;
    skills: string[];
    file_path: string;
    file_url: string;
    download_url?: string;
    thumbnail_url?: string;
}

interface CertificatesProps {
    certificates: CertificateItem[];
    loading: boolean;
}

const CATEGORY_TABS = [
    { key: 'all', label: 'Semua Modul' },
    { key: 'backend', label: 'Backend & SQL' },
    { key: 'frontend', label: 'Frontend & React' },
    { key: 'cloud_ai', label: 'Cloud & AI' },
    { key: 'foundations', label: 'Dasar & Manajemen' },
];

function matchesCategoryTab(category: string, tabKey: string): boolean {
    if (tabKey === 'all') {
        return true;
    }

    const cat = (category || '').toLowerCase().trim();

    if (tabKey === 'backend') {
        return (
            cat.includes('backend') ||
            cat.includes('back-end') ||
            cat.includes('database') ||
            /\bsql\b/.test(cat)
        );
    }

    if (tabKey === 'frontend') {
        return (
            cat.includes('frontend') ||
            cat.includes('front-end') ||
            cat.includes('react') ||
            cat.includes('web')
        );
    }

    if (tabKey === 'cloud_ai') {
        return (
            cat.includes('cloud') ||
            cat.includes('artificial intelligence') ||
            cat.includes('machine learning') ||
            cat.includes('data science') ||
            (!cat.includes('database') && /\bdata\b/.test(cat)) ||
            /\bai\b/.test(cat)
        );
    }

    if (tabKey === 'foundations') {
        return (
            cat.includes('software') ||
            cat.includes('programming') ||
            cat.includes('computer science') ||
            cat.includes('project') ||
            cat.includes('soft skill') ||
            /\bsoft\b/.test(cat) ||
            cat.includes('financ') ||
            cat.includes('dasar')
        );
    }

    return true;
}

function resolveThumbnailImageSrc(cert: CertificateItem): string | null {
    if (cert.thumbnail_url) {
        return cert.thumbnail_url;
    }

    if (
        cert.file_url &&
        /\.(png|jpe?g|webp|gif|svg)(\?.*)?$/i.test(cert.file_url)
    ) {
        return cert.file_url;
    }

    return null;
}

function CertificateThumbnail({
    src,
    title,
    category,
    issuer,
    isHero = false,
}: {
    src: string | null;
    title: string;
    category: string;
    issuer: string;
    isHero?: boolean;
}) {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const showFallback = !src || failedSrc === src;

    if (showFallback) {
        return (
            <div
                className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 via-zinc-50 to-amber-50/40 text-center dark:from-[#0a132c] dark:via-[#080e21] dark:to-[#111c3a] ${
                    isHero ? 'px-5 pt-10 pb-5' : 'p-4'
                }`}
            >
                <div
                    className={`flex items-center justify-center rounded-xl border ${
                        isHero
                            ? 'size-12 border-amber-500/30 bg-amber-500/10 text-amber-500'
                            : 'size-10 border-blue-400/25 bg-blue-500/10 text-blue-500 dark:text-amber-400'
                    }`}
                >
                    {isHero ? <Trophy size={22} /> : <Award size={18} />}
                </div>

                <div className="max-w-[90%] space-y-0.5">
                    <p className="truncate font-mono text-[10px] font-bold tracking-wider text-zinc-500 uppercase dark:text-amber-300/80">
                        {category}
                    </p>
                    <p className="line-clamp-2 text-xs font-bold text-zinc-800 dark:text-zinc-200">
                        {title}
                    </p>
                    <p className="truncate text-[10px] text-zinc-500 dark:text-zinc-400">
                        {issuer}
                    </p>
                </div>
            </div>
        );
    }

    return (
        <img
            src={src}
            alt={title}
            onError={() => setFailedSrc(src)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-103"
            loading={isHero ? 'eager' : 'lazy'}
        />
    );
}

export default function Certificates({
    certificates,
    loading,
}: CertificatesProps) {
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [previewDownloadUrl, setPreviewDownloadUrl] = useState<string | null>(
        null,
    );
    const [previewThumbnailUrl, setPreviewThumbnailUrl] = useState<
        string | null
    >(null);
    const [previewTitle, setPreviewTitle] = useState<string | null>(null);
    const [isPreviewOpen, setIsPreviewOpen] = useState(false);
    const [activeCategory, setActiveCategory] = useState<string>('all');

    const ITEMS_PER_PAGE = 6;
    const [expandedKey, setExpandedKey] = useState<string | null>(null);

    const safeCertificates = Array.isArray(certificates) ? certificates : [];
    const currentExpansionKey = `${activeCategory}:${safeCertificates.length}`;
    const isExpanded = expandedKey === currentExpansionKey;

    // Distinctly separate Achievement / Milestone (e.g. Coding Camp 2026 DBS Foundation) from Modular Courses
    const achievementCert = safeCertificates.find(
        (c) =>
            c.category.toLowerCase().includes('achievement') ||
            c.category.toLowerCase().includes('kelulusan') ||
            c.title.toLowerCase().includes('coding camp'),
    );

    const courseCertificates = achievementCert
        ? safeCertificates.filter((c) => c.id !== achievementCert.id)
        : safeCertificates;

    const filteredCourseCertificates = courseCertificates.filter((cert) =>
        matchesCategoryTab(cert.category, activeCategory),
    );

    const visibleCourseCertificates = isExpanded
        ? filteredCourseCertificates
        : filteredCourseCertificates.slice(0, ITEMS_PER_PAGE);

    const handlePreview = (cert: CertificateItem) => {
        setPreviewUrl(cert.file_url);
        setPreviewDownloadUrl(cert.download_url || cert.file_url);
        setPreviewThumbnailUrl(cert.thumbnail_url || null);
        setPreviewTitle(cert.title);
        setIsPreviewOpen(true);
    };

    const totalHours = safeCertificates.reduce((sum, cert) => {
        const match = cert.duration ? cert.duration.match(/\d+/) : null;

        return sum + (match ? parseInt(match[0], 10) : 0);
    }, 0);

    return (
        <section id="sertifikat" className="w-full space-y-6">
            {/* Section Header */}
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                <div>
                    <h3 className="flex items-center gap-2 text-xl font-black tracking-tight text-zinc-900 sm:text-2xl dark:text-white">
                        <span>Pencapaian & Sertifikasi</span>
                        <Sparkles
                            size={18}
                            className="fill-amber-500/20 text-amber-500"
                        />
                    </h3>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        Kompilasi pencapaian beasiswa intensif, kelulusan
                        program, dan lisensi kompetensi kurikulum resmi
                    </p>
                </div>

                {!loading && safeCertificates.length > 0 && (
                    <div className="flex w-fit items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 font-mono text-xs font-bold text-amber-700 shadow-2xs dark:border-amber-400/25 dark:bg-amber-400/10 dark:text-amber-300">
                        <span className="flex items-center gap-1.5">
                            <CheckCircle
                                size={12}
                                className="text-emerald-500"
                            />
                            {safeCertificates.length} Kredensial Resmi
                        </span>
                        {totalHours > 0 && (
                            <>
                                <span>•</span>
                                <span className="flex items-center gap-1.5">
                                    <Clock
                                        size={12}
                                        className="text-amber-500"
                                    />
                                    {totalHours} Jam Belajar
                                </span>
                            </>
                        )}
                    </div>
                )}
            </div>

            {loading ? (
                /* Skeleton Loader */
                <div className="luxury-card h-64 w-full animate-pulse rounded-2xl p-6" />
            ) : (
                <>
                    {/* 1. HERO SPOTLIGHT: PENCAPAIAN & KELULUSAN UTAMA (e.g. Coding Camp 2026 DBS Foundation) */}
                    {achievementCert && (
                        <div className="space-y-2">
                            <div className="flex items-center gap-1.5 font-mono text-xs font-bold tracking-wider text-amber-700 uppercase dark:text-amber-400">
                                <Trophy size={13} className="text-amber-500" />
                                <span>
                                    Pencapaian & Prestasi Terbesar (Major
                                    Milestone)
                                </span>
                            </div>

                            <div
                                onClick={() => handlePreview(achievementCert)}
                                className="luxury-card luxury-card-interactive group relative transform-gpu cursor-pointer overflow-hidden rounded-2xl border-amber-500/40 bg-gradient-to-br from-amber-500/5 via-white to-amber-600/10 p-5 shadow-[0_10px_35px_-5px_rgba(245,158,11,0.12)] transition-all duration-300 select-none sm:p-7 dark:border-amber-500/35 dark:via-[#091126]"
                            >
                                {/* Specular Rim */}
                                <div className="specular-top" />

                                {/* Radiant Golden Ambient Hairline */}
                                <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 opacity-90" />

                                <div className="grid grid-cols-1 items-center gap-6 sm:gap-7 md:grid-cols-12">
                                    {/* Left: Certificate Visual Mockup */}
                                    <div className="relative md:col-span-5">
                                        <div className="relative aspect-[1.414/1] w-full overflow-hidden rounded-xl border border-amber-500/30 bg-zinc-100 shadow-lg shadow-amber-500/10 dark:bg-[#060b19]">
                                            <CertificateThumbnail
                                                src={resolveThumbnailImageSrc(
                                                    achievementCert,
                                                )}
                                                title={achievementCert.title}
                                                category={
                                                    achievementCert.category
                                                }
                                                issuer={achievementCert.issuer}
                                                isHero
                                            />

                                            <div className="backdrop-blur-2xs absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                                                <span className="flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-zinc-900 shadow-xl">
                                                    <Eye size={13} />
                                                    <span>
                                                        Buka Sertifikat Resolusi
                                                        Penuh
                                                    </span>
                                                </span>
                                            </div>

                                            {/* Flagship Badge */}
                                            <div className="absolute top-2.5 left-2.5 flex items-center gap-1 rounded-md bg-gradient-to-r from-amber-500 to-amber-600 px-2.5 py-1 font-mono text-[10px] font-black text-white shadow-md">
                                                <Trophy
                                                    size={11}
                                                    className="text-yellow-200"
                                                />
                                                <span>Pencapaian Utama</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right: Credential Engineering Dossier */}
                                    <div className="flex flex-col justify-between space-y-4 md:col-span-7">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                                                <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/20 bg-amber-500/10 px-2 py-0.5 font-black tracking-wider text-amber-700 uppercase dark:text-amber-400">
                                                    <GraduationCap size={12} />
                                                    {achievementCert.category}
                                                </span>
                                                <span className="text-zinc-400">
                                                    •
                                                </span>
                                                <span className="font-semibold text-zinc-700 dark:text-zinc-200">
                                                    {achievementCert.issuer}
                                                </span>
                                                {achievementCert.duration && (
                                                    <>
                                                        <span className="text-zinc-400">
                                                            •
                                                        </span>
                                                        <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                                                            <Clock size={11} />
                                                            {
                                                                achievementCert.duration
                                                            }
                                                        </span>
                                                    </>
                                                )}
                                            </div>

                                            <h4 className="mt-2 text-lg leading-tight font-black text-zinc-900 transition-colors group-hover:text-amber-500 sm:text-xl dark:text-white">
                                                {achievementCert.title}
                                            </h4>

                                            {achievementCert.credential_id && (
                                                <div className="mt-2 flex items-center gap-1.5 font-mono text-xs text-zinc-600 dark:text-zinc-400">
                                                    <ShieldCheck
                                                        size={13}
                                                        className="shrink-0 text-emerald-500"
                                                    />
                                                    <span>
                                                        ID Kredensial Resmi:
                                                    </span>
                                                    <span className="font-bold text-zinc-900 select-all dark:text-zinc-100">
                                                        {
                                                            achievementCert.credential_id
                                                        }
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Skills / Curriculum Highlights */}
                                        {achievementCert.skills &&
                                            Array.isArray(
                                                achievementCert.skills,
                                            ) && (
                                                <div>
                                                    <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-wider text-zinc-400 uppercase">
                                                        Kurikulum & Cakupan
                                                        Keahlian Teruji:
                                                    </p>
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {achievementCert.skills.map(
                                                            (s) => (
                                                                <span
                                                                    key={s}
                                                                    className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 font-mono text-[10.5px] font-bold text-amber-800 shadow-2xs dark:text-amber-300"
                                                                >
                                                                    {s}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>
                                                </div>
                                            )}

                                        {/* Action buttons */}
                                        <div className="flex flex-wrap items-center gap-3 pt-1">
                                            <button
                                                type="button"
                                                className="luxury-btn-primary flex cursor-pointer items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold"
                                            >
                                                <Eye size={13} />
                                                <span>
                                                    Lihat Sertifikat Resolusi
                                                    Penuh
                                                </span>
                                            </button>

                                            <a
                                                href="https://www.dicoding.com/users/riedmarf12/academies"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                onClick={(e) =>
                                                    e.stopPropagation()
                                                }
                                                className="luxury-btn-secondary inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                                            >
                                                <span>
                                                    Profil Pembelajaran Dicoding
                                                </span>
                                                <ExternalLink
                                                    size={11}
                                                    className="opacity-70"
                                                />
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* 2. SUBSECTION: MODULAR COURSE CERTIFICATIONS & SKILL LICENSES */}
                    {courseCertificates.length > 0 && (
                        <div className="space-y-4 border-t border-zinc-200/60 pt-4 dark:border-white/[0.06]">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                    <h4 className="flex items-center gap-2 text-base font-bold tracking-tight text-zinc-900 sm:text-lg dark:text-white">
                                        <span>
                                            Lisensi & Sertifikasi Keahlian
                                            Modular
                                        </span>
                                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-bold text-zinc-600 dark:bg-white/[0.06] dark:text-zinc-300">
                                            {courseCertificates.length} Modul
                                            Resmi
                                        </span>
                                    </h4>
                                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                                        Kelulusan kurikulum teknis spesifik
                                        untuk backend, frontend, database, dan
                                        cloud computing
                                    </p>
                                </div>

                                {/* Category Tabs */}
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {CATEGORY_TABS.map((tab) => {
                                        const count = courseCertificates.filter(
                                            (cert) =>
                                                matchesCategoryTab(
                                                    cert.category,
                                                    tab.key,
                                                ),
                                        ).length;

                                        return (
                                            <button
                                                key={tab.key}
                                                type="button"
                                                onClick={() => {
                                                    setActiveCategory(tab.key);
                                                    setExpandedKey(null);
                                                }}
                                                className={`flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                                                    activeCategory === tab.key
                                                        ? 'bg-zinc-900 font-bold text-white shadow-xs dark:bg-amber-400 dark:text-zinc-950'
                                                        : 'bg-zinc-100/90 text-zinc-600 hover:bg-zinc-200/70 dark:bg-white/[0.04] dark:text-zinc-400 dark:hover:bg-white/[0.08]'
                                                }`}
                                            >
                                                <span>{tab.label}</span>
                                                <span
                                                    className={`py-0.2 rounded-full px-1.5 font-mono text-[10px] ${
                                                        activeCategory ===
                                                        tab.key
                                                            ? 'bg-white/20 text-white dark:bg-black/20 dark:text-zinc-950'
                                                            : 'bg-zinc-200/80 text-zinc-500 dark:bg-white/[0.08] dark:text-zinc-400'
                                                    }`}
                                                >
                                                    {count}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* 3-Column Grid for Course Certificates */}
                            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                                {visibleCourseCertificates.map((cert) => (
                                    <div
                                        key={cert.id}
                                        onClick={() => handlePreview(cert)}
                                        className="luxury-card luxury-card-interactive group relative flex transform-gpu cursor-pointer flex-col justify-between overflow-hidden rounded-xl p-4 transition-all duration-300 select-none sm:p-4.5 dark:border-blue-400/15"
                                    >
                                        {/* Specular Rim */}
                                        <div className="specular-top" />

                                        <div>
                                            {/* Thumbnail Preview */}
                                            <div className="relative mb-3 aspect-[1.414/1] w-full overflow-hidden rounded-lg border border-zinc-200/90 bg-zinc-100 shadow-xs dark:border-blue-400/20 dark:bg-[#091126]">
                                                <CertificateThumbnail
                                                    src={resolveThumbnailImageSrc(
                                                        cert,
                                                    )}
                                                    title={cert.title}
                                                    category={cert.category}
                                                    issuer={cert.issuer}
                                                />

                                                <div className="backdrop-blur-2xs absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                                                    <span className="flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-zinc-900 shadow-md">
                                                        <Eye size={12} />
                                                        <span>Pratinjau</span>
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Metadata */}
                                            <div className="flex items-center justify-between font-mono text-[9.5px]">
                                                <span className="font-bold tracking-wider text-zinc-500 uppercase dark:text-zinc-400">
                                                    {cert.category}
                                                </span>
                                                <div className="flex items-center gap-1 text-zinc-500 dark:text-zinc-400">
                                                    {cert.duration && (
                                                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                                            {cert.duration}
                                                        </span>
                                                    )}
                                                    <span>•</span>
                                                    <span>{cert.date}</span>
                                                </div>
                                            </div>

                                            {/* Title */}
                                            <h4 className="mt-1.5 text-xs leading-snug font-bold text-zinc-900 transition-colors group-hover:text-violet-600 sm:text-sm dark:text-white dark:group-hover:text-violet-400">
                                                {cert.title}
                                            </h4>

                                            {/* Skills */}
                                            {cert.skills &&
                                                Array.isArray(cert.skills) && (
                                                    <div className="mt-2.5 flex flex-wrap gap-1">
                                                        {cert.skills.map(
                                                            (s) => (
                                                                <span
                                                                    key={s}
                                                                    className="rounded-md border border-zinc-200/70 bg-zinc-50 px-1.5 py-0.5 font-mono text-[8.5px] font-medium text-zinc-600 dark:border-white/[0.06] dark:bg-white/[0.025] dark:text-zinc-300"
                                                                >
                                                                    {s}
                                                                </span>
                                                            ),
                                                        )}
                                                    </div>
                                                )}
                                        </div>

                                        {/* Bottom Issuer / ID */}
                                        <div className="mt-3.5 flex items-center justify-between border-t border-zinc-200/70 pt-2 font-mono text-[10px] text-zinc-500 dark:border-white/[0.06] dark:text-zinc-400">
                                            <span className="max-w-[180px] truncate font-medium">
                                                {cert.credential_id
                                                    ? `ID: ${cert.credential_id}`
                                                    : cert.issuer}
                                            </span>
                                            <span className="flex items-center gap-1 font-semibold text-violet-600 dark:text-violet-400">
                                                <Eye size={11} /> Lihat
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Expand/Collapse Button */}
                            {!loading &&
                                filteredCourseCertificates.length >
                                    ITEMS_PER_PAGE && (
                                    <div className="mt-6 flex w-full justify-center">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (isExpanded) {
                                                    document
                                                        .getElementById(
                                                            'sertifikat',
                                                        )
                                                        ?.scrollIntoView({
                                                            behavior: 'smooth',
                                                        });
                                                    setTimeout(
                                                        () =>
                                                            setExpandedKey(
                                                                null,
                                                            ),
                                                        100,
                                                    );
                                                } else {
                                                    setExpandedKey(
                                                        currentExpansionKey,
                                                    );
                                                }
                                            }}
                                            className="luxury-btn-secondary flex cursor-pointer items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-bold text-zinc-800 shadow-xs dark:text-zinc-200"
                                        >
                                            <span>
                                                {isExpanded
                                                    ? 'Tampilkan Lebih Sedikit'
                                                    : `Tampilkan Semua (${filteredCourseCertificates.length} Sertifikat)`}
                                            </span>
                                            {isExpanded ? (
                                                <ChevronUp size={13} />
                                            ) : (
                                                <ChevronDown size={13} />
                                            )}
                                        </button>
                                    </div>
                                )}
                        </div>
                    )}
                </>
            )}

            {/* Certificate High-Res Modal */}
            <CertificatePreviewModal
                isOpen={isPreviewOpen}
                onClose={() => setIsPreviewOpen(false)}
                title={previewTitle || ''}
                fileUrl={previewUrl || ''}
                downloadUrl={previewDownloadUrl || null}
                thumbnailUrl={previewThumbnailUrl || null}
            />
        </section>
    );
}
