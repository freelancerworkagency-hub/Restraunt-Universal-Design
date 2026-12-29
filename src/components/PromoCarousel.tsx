import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { DishImage } from './DishImage';

export interface AdSlide {
  id: string;
  eyebrow: string;
  title: string;
  highlight: string;
  subtitle: string;
  ctaLabel: string;
  image: string;
  bgClass: string;
  onAction: () => void;
}

interface PromoCarouselProps {
  slides: AdSlide[];
  intervalMs?: number;
}

export function PromoCarousel({ slides, intervalMs = 4600 }: PromoCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const count = slides.length;

  const goTo = useCallback(
    (idx: number) => {
      if (count === 0) return;
      setActiveIndex((idx + count) % count);
    },
    [count]
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [count, isPaused, intervalMs]);

  if (count === 0) return null;

  return (
    <section aria-label="Featured showcase highlights" className="relative w-full">
      <div
        className="relative overflow-hidden bg-[#141413] group select-none border-b border-[#E6E6E2]"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onPointerEnter={() => setIsPaused(true)}
        onPointerLeave={() => setIsPaused(false)}
        onFocus={() => setIsPaused(true)}
        onBlur={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        onTouchCancel={() => setIsPaused(false)}
      >
        {/* Measured top scrim so floating emblem, location, and user control read clearly */}
        <div
          aria-hidden="true"
          className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-black/65 via-black/25 to-transparent z-20 pointer-events-none"
        />

        {/* Sliding Track */}
        <div
          className="flex transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {slides.map((slide) => (
            <div
              key={slide.id}
              className={`relative w-full shrink-0 h-[250px] sm:h-[290px] lg:h-[330px] ${slide.bgClass} overflow-hidden`}
            >
              <div className="absolute inset-0">
                <DishImage
                  src={slide.image}
                  alt={slide.title}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/78 via-black/48 to-black/15" />
              </div>

              <div className="relative z-10 h-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 pt-16 sm:pt-20 pb-8 flex flex-col justify-center">
                <div className="max-w-[90%] sm:max-w-[65%] lg:max-w-[52%]">
                  {slide.eyebrow && (
                    <p className="text-xs font-medium text-white/75 tracking-wide">
                      {slide.eyebrow}
                    </p>
                  )}
                  <h1 className="font-display text-2xl sm:text-3xl lg:text-[2.6rem] font-semibold text-white tracking-tight leading-[1.1] mt-2 [text-wrap:balance]">
                    {slide.title}{' '}
                    <span className="text-white/70 font-normal">{slide.highlight}</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-white/80 mt-2.5 line-clamp-2 max-w-md leading-relaxed">
                    {slide.subtitle}
                  </p>
                  <div className="mt-4 sm:mt-5">
                    <button
                      type="button"
                      onClick={slide.onAction}
                      className="inline-flex items-center gap-2 h-9 sm:h-10 px-5 rounded-full bg-white hover:bg-white/90 text-[#111111] text-xs sm:text-sm font-medium transition-colors whitespace-nowrap"
                    >
                      <span>{slide.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Hover Prev / Next Controls */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="hidden sm:flex absolute left-4 top-[56%] -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/35 hover:bg-black/60 text-white items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity backdrop-blur-sm"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="hidden sm:flex absolute right-4 top-[56%] -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-black/35 hover:bg-black/60 text-white items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity backdrop-blur-sm"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Minimalist Hairline Pagination Dots */}
        {count > 1 && (
          <div
            className="absolute bottom-3.5 right-4 sm:right-8 z-20 flex items-center gap-1.5"
            role="tablist"
            aria-label="Slide selector"
          >
            {slides.map((slide, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={slide.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={`Slide ${idx + 1}: ${slide.title}`}
                  onClick={() => goTo(idx)}
                  className={`h-[3px] rounded-full transition-all duration-300 ${
                    active ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/75'
                  }`}
                />
              );
            })}
          </div>
        )}

        {/* Subtle Progress Line that pauses when hovered/pointed */}
        {count > 1 && (
          <div className="absolute bottom-0 inset-x-0 h-[2px] bg-white/15 z-20 pointer-events-none">
            <div
              key={activeIndex}
              className="h-full bg-white origin-left"
              style={{
                animation: `adSlideProgress ${intervalMs}ms linear forwards`,
                animationPlayState: isPaused ? 'paused' : 'running',
              }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
