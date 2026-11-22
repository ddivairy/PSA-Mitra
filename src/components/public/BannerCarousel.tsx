'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import type { BannerSlide } from '@/src/data/banners';

type Props = {
  slides: BannerSlide[];
  autoPlayMs?: number;
};

export function BannerCarousel({ slides, autoPlayMs = 6000 }: Props) {
  const [active, setActive] = useState(0);
  const [pausedByUser, setPausedByUser] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focusWithin, setFocusWithin] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const regionId = useId();
  const total = slides.length;
  const paused = pausedByUser || hovered || focusWithin || reducedMotion || !hydrated;

  useEffect(() => {
    setHydrated(true);
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const goTo = useCallback((index: number) => {
    if (total === 0) return;
    setActive((index + total) % total);
  }, [total]);

  const next = useCallback(() => goTo(active + 1), [active, goTo]);
  const prev = useCallback(() => goTo(active - 1), [active, goTo]);

  useEffect(() => {
    if (paused || total < 2) return;
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % total);
    }, autoPlayMs);
    return () => window.clearInterval(timer);
  }, [paused, total, autoPlayMs]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      next();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      prev();
    }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = e.clientX;
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return;
    const delta = e.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(delta) < 48) return;
    if (delta < 0) next();
    else prev();
  };

  if (total === 0) return null;

  return (
    <section className="public-container pt-10 sm:pt-14" aria-labelledby={`${regionId}-heading`}>
      <h2 id={`${regionId}-heading`} className="sr-only">Sorotan program dan kemitraan</h2>
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Sorotan program dan kemitraan"
        className="public-surface-dark relative overflow-hidden rounded-[2rem] border border-[#1b4462]"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocusWithin(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusWithin(false);
        }}
        onKeyDown={onKeyDown}
      >
        <div
          className="flex transition-transform duration-[var(--public-duration-slow)] ease-[var(--public-ease-standard)] motion-reduce:transition-none"
          style={{ transform: `translateX(-${active * 100}%)` }}
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { pointerStartX.current = null; }}
        >
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} dari ${total}: ${slide.title}`}
              aria-hidden={index !== active}
              className="relative min-w-full"
            >
              <div className="grid min-h-[360px] sm:min-h-[400px] lg:min-h-[420px] lg:grid-cols-12">
                <div className="relative min-h-[220px] lg:col-span-7 lg:min-h-full">
                  <Image
                    src={slide.image}
                    alt={slide.alt}
                    fill
                    priority={index === 0}
                    loading={index === 0 ? 'eager' : 'lazy'}
                    sizes="(min-width: 1024px) 58vw, 100vw"
                    className="object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#071827]/75 via-[#071827]/20 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-[#071827]/10 lg:to-[#071827]/45" aria-hidden="true" />
                </div>
                <div className="relative flex flex-col justify-center px-6 py-8 sm:px-8 lg:col-span-5 lg:px-10 lg:py-10">
                  <p className="public-eyebrow !text-[#9ec8eb] before:bg-[#9ec8eb]">{slide.eyebrow}</p>
                  <h3 className="mt-3 font-[family-name:var(--font-display)] text-2xl font-bold tracking-tight text-white sm:text-3xl">{slide.title}</h3>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#d5e4f0] sm:text-base">{slide.description}</p>
                  <div className="mt-6">
                    <Link
                      href={slide.ctaHref}
                      tabIndex={index === active ? 0 : -1}
                      className="public-btn-primary !bg-white !text-[var(--public-navy)] !shadow-none hover:!bg-[#eef6ff]"
                    >
                      {slide.ctaLabel}
                      <ChevronRight size={16} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-[#071827]/35 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec8eb]"
              aria-label="Slide sebelumnya"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setPausedByUser((v) => !v)}
              className="inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-white/20 px-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec8eb]"
              aria-label={pausedByUser || reducedMotion ? 'Putar carousel' : 'Jeda carousel'}
              aria-pressed={pausedByUser}
              disabled={reducedMotion}
            >
              {pausedByUser || reducedMotion ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
              <span className="hidden sm:inline">{reducedMotion ? 'Autoplay mati' : pausedByUser ? 'Putar' : 'Jeda'}</span>
            </button>
            <button
              type="button"
              onClick={next}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec8eb]"
              aria-label="Slide berikutnya"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2" role="tablist" aria-label="Pilih slide">
            {slides.map((slide, index) => {
              const isActive = index === active;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-label={`Ke slide ${index + 1}: ${slide.title}`}
                  onClick={() => goTo(index)}
                  className={['h-11 w-11 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#9ec8eb]', isActive ? '' : ''].join(' ')}
                >
                  <span className={['mx-auto block h-2.5 rounded-full transition-all duration-[var(--public-duration-base)]', isActive ? 'w-8 bg-white' : 'w-2.5 bg-white/45 hover:bg-white/70'].join(' ')} />
                </button>
              );
            })}
          </div>
        </div>
        <p className="sr-only" aria-live="polite">{`Slide ${active + 1} dari ${total}`}</p>
      </div>
    </section>
  );
}