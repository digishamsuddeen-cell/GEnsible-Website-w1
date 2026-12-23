"use client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import type { Settings } from "@/lib/settings-defaults";
import { Wordmark } from "../wordmark";

export function Hero({ hero }: { hero: Settings["hero"] }) {
  const { slides } = hero, n = slides.length;
  const [i, setI] = useState(0), start = useRef<number | null>(null);
  const go = (d: number) => n > 1 && setI((v) => (v + d + n) % n);
  const isMark = hero.heading.trim().toUpperCase() === "GENSIBLE";
  return (
    <section aria-labelledby="hero-title" className="wrap overflow-x-clip pt-5 pb-10 sm:pt-7">
      <div className="stage relative select-none">
        <p className="label in-rise mb-[1.6cqw] text-right text-[clamp(.75rem,1.7cqw,1.25rem)]! ">{hero.tagline}</p>
        <h1 id="hero-title" className="parallax-slow relative z-0">
          {isMark ? <Wordmark className="in-wipe mx-auto block h-auto w-full" />
            : <span className="display in-wipe block text-center whitespace-nowrap" style={{ fontSize: `${Math.min(26, 148 / Math.max(4, hero.heading.length))}cqw` }}>{hero.heading}</span>}
        </h1>
        <div className="stage-panel relative z-10 transition-colors duration-700" style={{ background: slides[i]?.tint || "var(--color-plate)", touchAction: "pan-y" }}
          onPointerDown={(e) => { start.current = e.clientX; }} onPointerCancel={() => { start.current = null; }}
          onPointerUp={(e) => { if (start.current === null) return; const d = e.clientX - start.current; start.current = null; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); }}>
          <div className="parallax-fast stage-fig pointer-events-none">
            <div className="in-rise-lg absolute inset-0" style={{ animationDelay: ".15s" }}>
              {slides.map((s, k) => (
                <div key={k} aria-hidden={k !== i} className="absolute inset-0 transition-[opacity,transform] duration-700 ease-(--ease-out)" style={{ opacity: k === i ? 1 : 0, transform: k === i ? "none" : `translateX(${k < i ? -5 : 5}%)` }}>
                  <Image src={s.image} alt={k === i ? `Model wearing ${s.label}, front and back` : ""} width={s.width || 1600} height={s.height || 1600} data-wide={s.width / s.height > 1.25}
                    sizes="(min-width:768px) 75vw, 190vw" quality={88} priority={k === 0} loading={k === 0 ? undefined : "lazy"} draggable={false} />
                </div>
              ))}
            </div>
          </div>
          <div className="absolute bottom-[4cqw] left-[4cqw] z-10 w-56 bg-paper p-5 sm:w-72 sm:p-7 md:bottom-[3.5cqw] md:left-[5cqw]">
            {n > 1 && (
              <button className="group block w-full text-left" onClick={() => go(1)} aria-label={`Next look. Showing ${i + 1} of ${n}, ${slides[i].label}`}>
                <span className="label flex justify-between text-base!">Swipe <span className="font-medium text-mute" aria-hidden>{i + 1}/{n}</span></span>
                <span className="arrow mt-3 mb-4 block w-4/5! group-hover:w-full!" />
              </button>
            )}
            <Link href={hero.ctaHref} className="group label flex min-h-6 items-center gap-3 text-sm! text-mute transition-colors hover:text-ink sm:text-base!">{hero.ctaLabel}</Link>
          </div>
          {slides[i] && <Link href={slides[i].href || "/shop"} className="label absolute right-[3cqw] bottom-[3.5cqw] z-10 bg-ink px-3 py-2 text-paper max-sm:hidden">{slides[i].label}</Link>}
        </div>
        <p role="status" className="sr-only">{slides[i]?.label}</p>
      </div>
      {hero.description && <p className="mt-5 max-w-md text-mute sm:ml-auto sm:text-right">{hero.description}</p>}
    </section>
  );
}
