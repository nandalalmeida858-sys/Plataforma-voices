import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Executa animações sutis de entrada com GSAP dentro de um escopo de referência.
 * Respeita prefers-reduced-motion e não cria movimento contínuo.
 */
export function useVozesEntrance(
  containerRef: RefObject<HTMLElement | null>,
  deps: unknown[] = []
) {
  useEffect(() => {
    const el = containerRef.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const heroItems = el.querySelectorAll('[data-motion="hero"]');
      if (heroItems.length > 0) {
        gsap.from(heroItems, {
          opacity: 0,
          y: 12,
          duration: 0.36,
          stagger: 0.06,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      }

      const staggerItems = el.querySelectorAll('[data-motion="item"]');
      if (staggerItems.length > 0) {
        gsap.from(staggerItems, {
          opacity: 0,
          y: 10,
          duration: 0.3,
          stagger: 0.045,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      }

      const scrollItems = el.querySelectorAll<HTMLElement>('[data-motion="scroll"]');
      scrollItems.forEach((section) => {
        gsap.from(section, {
          opacity: 0,
          y: 14,
          duration: 0.38,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 88%',
            once: true,
          },
        });
      });
    }, el);

    return () => {
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
