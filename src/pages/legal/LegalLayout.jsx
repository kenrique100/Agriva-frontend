import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Sprout, Printer, ShieldCheck, FileText } from "lucide-react";

import agrivaEmblem from "../../assets/agriva_emblem.png";
import farmBackground from "../../assets/vineyard-france.jpg";

export default function LegalLayout({ title, subtitle, lastUpdated, effectiveDate, icon = "terms", sections }) {
    const [activeId, setActiveId] = useState(sections[0]?.id);

    useEffect(() => {
        window.scrollTo(0, 0);
        document.title = `${title} | Agriva`;
    }, [title]);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                const visible = entries.filter((e) => e.isIntersecting);
                if (visible.length) {
                    visible.sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
                    setActiveId(visible[0].target.id);
                }
            },
            { rootMargin: "-90px 0px -65% 0px", threshold: 0 }
        );
        sections.forEach((s) => {
            const el = document.getElementById(s.id);
            if (el) observer.observe(el);
        });
        return () => observer.disconnect();
    }, [sections]);

    const scrollTo = (id) => (e) => {
        e.preventDefault();
        document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
        setActiveId(id);
    };

    const HeaderIcon = icon === "privacy" ? ShieldCheck : FileText;

    const heroStyle = farmBackground
        ? { backgroundImage: `url(${farmBackground})` }
        : { backgroundColor: "#082312" };

    return (
        <div className="min-h-screen bg-[#f3f6f4] font-sans antialiased text-[#14251b]">
            <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#e2e8e4] print:hidden">
                <div className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 h-[64px] flex items-center justify-between">
                    <Link to="/" className="inline-flex items-center gap-2.5 no-underline">
                        <img src={agrivaEmblem} alt="Agriva emblem" className="w-9 h-9 object-contain" />
                        <span className="text-[#15803d] text-[22px] font-[850] tracking-[-1px]">AGRIVA</span>
                    </Link>
                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => window.print()}
                            className="hidden sm:inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#dce6de] bg-[#f8faf8] text-[12px] font-bold text-[#34483a] hover:bg-[#eaf4ec] hover:text-[#15803d] transition-colors"
                        >
                            <Printer size={15} /> Print
                        </button>
                        <Link
                            to="/register"
                            className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-[#16a34a] hover:bg-[#15803d] text-white text-[12px] font-bold no-underline transition-colors"
                        >
                            <ArrowLeft size={15} /> Back to sign up
                        </Link>
                    </div>
                </div>
            </header>

            <main className="max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
                <section
                    className="relative overflow-hidden rounded-[22px] text-white bg-cover bg-center shadow-[0_24px_65px_rgba(21,48,31,0.12)]"
                    style={heroStyle}
                >
                    <div className="absolute inset-0 bg-gradient-to-b from-[#082312]/58 via-[#082312]/72 to-[#05180c]/92 pointer-events-none" />
                    <div className="relative z-10 p-7 sm:p-10 lg:p-12">
                        <span className="inline-flex items-center gap-2 mb-4 text-[#b8f7c7] text-[11px] font-extrabold tracking-[1.3px]">
                            <Sprout size={16} /> AGRIVA LEGAL
                        </span>
                        <div className="flex items-start gap-4">
                            <div className="hidden sm:grid place-items-center w-[52px] h-[52px] rounded-xl bg-white/15 border border-white/35 shrink-0">
                                <HeaderIcon size={26} className="text-[#69f0a1]" />
                            </div>
                            <div>
                                <h1 className="text-[clamp(28px,3.2vw,42px)] font-[850] leading-[1.15] tracking-[-1.3px] mb-3">{title}</h1>
                                <p className="max-w-[640px] text-[14px] sm:text-[15px] text-[#f0f7f1] leading-[1.8] m-0">{subtitle}</p>
                            </div>
                        </div>
                        <div className="flex flex-wrap gap-x-8 gap-y-2 mt-7 pt-5 border-t border-white/25 text-[12px] text-[#e4eee5]">
                            <span>Last updated: <strong className="text-white font-[750]">{lastUpdated}</strong></span>
                            <span>Effective date: <strong className="text-white font-[750]">{effectiveDate}</strong></span>
                        </div>
                    </div>
                </section>

                <div className="mt-6 lg:mt-8 grid grid-cols-1 lg:grid-cols-[270px_1fr] gap-6 lg:gap-8 items-start">
                    <aside className="lg:sticky lg:top-[88px] bg-white border border-[#e2e8e4] rounded-[16px] p-5 print:hidden">
                        <h2 className="text-[13px] font-[750] text-[#1b3023] pb-3 mb-3 border-b border-[#edf1ed]">On this page</h2>
                        <nav aria-label="Table of contents">
                            <ul className="m-0 p-0 list-none flex flex-col gap-0.5 max-h-[60vh] overflow-y-auto">
                                {sections.map((s) => {
                                    const active = activeId === s.id;
                                    return (
                                        <li key={s.id}>
                                            <a
                                                href={`#${s.id}`}
                                                onClick={scrollTo(s.id)}
                                                className={`block px-3 py-2 rounded-md text-[12px] leading-snug no-underline transition-colors border-l-2 ${
                                                    active
                                                        ? "bg-[#eaf4ec] text-[#15803d] font-bold border-[#16a34a]"
                                                        : "text-[#56665b] border-transparent hover:bg-[#f4f7f5] hover:text-[#15803d]"
                                                }`}
                                            >
                                                {s.title}
                                            </a>
                                        </li>
                                    );
                                })}
                            </ul>
                        </nav>
                    </aside>

                    <article className="bg-white border border-[#e2e8e4] rounded-[22px] shadow-[0_24px_65px_rgba(21,48,31,0.06)] p-6 sm:p-10 lg:p-12">
                        {sections.map((s, i) => (
                            <section
                                key={s.id}
                                id={s.id}
                                className={`scroll-mt-[90px] ${i !== sections.length - 1 ? "pb-9 mb-9 border-b border-[#edf1ed]" : ""}`}
                            >
                                <h2 className="text-[20px] sm:text-[22px] font-[850] tracking-[-0.5px] text-[#14251b] mb-4">{s.title}</h2>
                                <div className="legal-body text-[14px] text-[#3d4f43] leading-[1.9] flex flex-col gap-4 max-w-[75ch]">
                                    {s.content}
                                </div>
                            </section>
                        ))}
                    </article>
                </div>

                <footer className="mt-8 pb-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[12px] text-[#6c7b70] print:hidden">
                    <span>&copy; {new Date().getFullYear()} Agriva. All rights reserved.</span>
                    <nav className="flex items-center gap-5">
                        <Link to="/terms" className="text-[#15803d] font-bold hover:text-[#166534] hover:underline">Terms of Service</Link>
                        <Link to="/privacy" className="text-[#15803d] font-bold hover:text-[#166534] hover:underline">Privacy Policy</Link>
                        <Link to="/login" className="text-[#15803d] font-bold hover:text-[#166534] hover:underline">Sign in</Link>
                    </nav>
                </footer>
            </main>
        </div>
    );
}

/* ---------- Small shared building blocks for legal copy ---------- */

export const P = ({ children }) => <p className="m-0">{children}</p>;

export const UL = ({ items }) => (
    <ul className="m-0 pl-0 list-none flex flex-col gap-2.5">
        {items.map((item, i) => (
            <li key={i} className="flex items-start gap-3">
                <span className="mt-[11px] w-1.5 h-1.5 rounded-full bg-[#16a34a] shrink-0" />
                <span>{item}</span>
            </li>
        ))}
    </ul>
);

export const Callout = ({ children }) => (
    <div className="p-4 bg-[#f8faf8] border border-[#e0e9e1] rounded-[10px] text-[13px] text-[#34483a] leading-[1.8]">{children}</div>
);

export const A = ({ to, children }) => (
    <Link to={to} className="text-[#15803d] font-bold hover:text-[#166534] hover:underline">{children}</Link>
);

export const Mail = ({ address }) => (
    <a href={`mailto:${address}`} className="text-[#15803d] font-bold hover:text-[#166534] hover:underline">{address}</a>
);