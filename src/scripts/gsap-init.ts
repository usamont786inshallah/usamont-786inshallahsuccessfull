import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export function initGsapAnimations() {
  // Respect user preference for reduced motion (WCAG accessibility standard)
  const mm = gsap.matchMedia();

  mm.add('(prefers-reduced-motion: reduce)', () => {
    // If user prefers reduced motion, immediately reveal everything without movement
    gsap.set('[data-gsap], [data-gsap-head]', {
      autoAlpha: 1,
      y: 0,
      x: 0,
      scale: 1,
      clearProps: 'all'
    });
    const progressBar = document.querySelector<HTMLElement>('#process-progress-bar');
    if (progressBar) progressBar.style.transform = 'scaleX(1)';
  });

  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // -------------------------------------------------------------------------
    // 1. HERO SECTION ENTRANCE TIMELINE
    // -------------------------------------------------------------------------
    const heroBadge = document.querySelector('[data-gsap="hero-badge"]');
    if (heroBadge) {
      const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      heroTl.fromTo(
        heroBadge,
        { autoAlpha: 0, y: -16 },
        { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power2.out' }
      );

      const heroTitle = document.querySelector('[data-gsap="hero-title"]');
      if (heroTitle) {
        heroTl.fromTo(
          heroTitle,
          { autoAlpha: 0, y: 25 },
          { autoAlpha: 1, y: 0, duration: 0.8 },
          '-=0.3'
        );
      }

      const heroDesc = document.querySelector('[data-gsap="hero-desc"]');
      if (heroDesc) {
        heroTl.fromTo(
          heroDesc,
          { autoAlpha: 0, y: 20 },
          { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' },
          '-=0.4'
        );
      }

      const heroCtas = document.querySelectorAll('[data-gsap="hero-cta"]');
      if (heroCtas.length > 0) {
        heroTl.fromTo(
          heroCtas,
          { autoAlpha: 0, y: 16, scale: 0.96 },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, stagger: 0.1, ease: 'back.out(1.4)' },
          '-=0.3'
        );
      }

      const heroTrust = document.querySelectorAll('[data-gsap="hero-trust"]');
      if (heroTrust.length > 0) {
        heroTl.fromTo(
          heroTrust,
          { autoAlpha: 0, y: 15 },
          { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' },
          '-=0.2'
        );
      }

      const heroPhoto = document.querySelector('[data-gsap="hero-photo"]');
      if (heroPhoto) {
        heroTl.fromTo(
          heroPhoto,
          { autoAlpha: 0, scale: 0.94, y: 20 },
          { autoAlpha: 1, scale: 1, y: 0, duration: 0.9, ease: 'power3.out' },
          '-=0.8'
        );
      }

      const heroCard = document.querySelector('[data-gsap="hero-card"]');
      if (heroCard) {
        heroTl.fromTo(
          heroCard,
          { autoAlpha: 0, x: -30, scale: 0.9 },
          { autoAlpha: 1, x: 0, scale: 1, duration: 0.75, ease: 'back.out(1.4)' },
          '-=0.4'
        );

        // Continuous subtle breathing float on the clinical hero badge
        gsap.to(heroCard, {
          y: '-=6',
          duration: 3.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
          delay: 1.2
        });
      }
    }

    // -------------------------------------------------------------------------
    // 2. HERO PHOTOGRAPHIC PARALLAX SCRUB
    // -------------------------------------------------------------------------
    const heroPhotoImg = document.querySelector<HTMLElement>('[data-gsap="hero-photo"] img');
    if (heroPhotoImg) {
      gsap.to(heroPhotoImg, {
        yPercent: 10,
        ease: 'none',
        scrollTrigger: {
          trigger: '[data-gsap="hero-photo"]',
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.2
        }
      });
    }

    const heroInsetCard = document.querySelector<HTMLElement>('[data-gsap="hero-card"]');
    if (heroInsetCard) {
      gsap.to(heroInsetCard, {
        yPercent: -22,
        ease: 'none',
        scrollTrigger: {
          trigger: heroInsetCard,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1.4
        }
      });
    }

    // -------------------------------------------------------------------------
    // 3. LIVE ROLLING NUMERICAL COUNTERS
    // -------------------------------------------------------------------------
    const counterElements = document.querySelectorAll<HTMLElement>('[data-counter]');
    counterElements.forEach((counter) => {
      const targetVal = parseFloat(counter.getAttribute('data-counter') || '0');
      const suffix = counter.getAttribute('data-counter-suffix') || '';
      const counterObj = { val: 0 };

      gsap.to(counterObj, {
        val: targetVal,
        duration: 1.8,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: counter,
          start: 'top 90%',
          once: true
        },
        onUpdate: () => {
          counter.textContent = `${Math.floor(counterObj.val)}${suffix}`;
        }
      });
    });

    // -------------------------------------------------------------------------
    // 4. SET INITIAL HIDDEN STATES FOR SCROLL REVEALS
    // -------------------------------------------------------------------------
    const setIfExists = (selector: string, vars: gsap.TweenVars) => {
      const els = document.querySelectorAll(selector);
      if (els.length > 0) {
        gsap.set(els, vars);
      }
    };

    setIfExists('[data-gsap-head]', { autoAlpha: 0, y: 24 });
    setIfExists('[data-gsap="serve-card"]', { autoAlpha: 0, y: 30, scale: 0.97 });
    setIfExists('[data-gsap="solution-card"]', { autoAlpha: 0, y: 35, scale: 0.97 });
    setIfExists('[data-gsap="challenge-card"]', { autoAlpha: 0, y: 30 });
    setIfExists('[data-gsap="why-card"]', { autoAlpha: 0, y: 30, scale: 0.96 });
    setIfExists('[data-gsap="how-step"]', { autoAlpha: 0, y: 30, scale: 0.96 });
    setIfExists('[data-gsap="job-card"]', { autoAlpha: 0, y: 30 });
    setIfExists('[data-gsap="cta-candidate"]', { autoAlpha: 0, x: -30 });
    setIfExists('[data-gsap="cta-client"]', { autoAlpha: 0, x: 30 });

    // -------------------------------------------------------------------------
    // 5. SECTION HEADINGS REVEAL
    // -------------------------------------------------------------------------
    document.querySelectorAll('[data-gsap-head]').forEach((heading) => {
      gsap.to(heading, {
        autoAlpha: 1,
        y: 0,
        duration: 0.65,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: heading,
          start: 'top 88%',
          once: true
        }
      });
    });

    // -------------------------------------------------------------------------
    // 6. WHO WE SERVE (SECTOR CARDS)
    // -------------------------------------------------------------------------
    if (document.querySelectorAll('[data-gsap="serve-card"]').length > 0) {
      ScrollTrigger.batch('[data-gsap="serve-card"]', {
        start: 'top 88%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power2.out',
            overwrite: 'auto'
          })
      });
    }

    // -------------------------------------------------------------------------
    // 7. STAFFING SOLUTIONS (4 CATEGORY CARDS)
    // -------------------------------------------------------------------------
    if (document.querySelectorAll('[data-gsap="solution-card"]').length > 0) {
      ScrollTrigger.batch('[data-gsap="solution-card"]', {
        start: 'top 86%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.7,
            stagger: 0.12,
            ease: 'power2.out',
            overwrite: 'auto'
          })
      });
    }

    // -------------------------------------------------------------------------
    // 8. WORKFORCE CHALLENGES (EDITORIAL ISSUE CARDS)
    // -------------------------------------------------------------------------
    if (document.querySelectorAll('[data-gsap="challenge-card"]').length > 0) {
      ScrollTrigger.batch('[data-gsap="challenge-card"]', {
        start: 'top 86%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.12,
            ease: 'power2.out',
            overwrite: 'auto'
          })
      });
    }

    // -------------------------------------------------------------------------
    // 9. WHY USAMONT & ANIMATED SVG MOUNTAIN DRAWING
    // -------------------------------------------------------------------------
    if (document.querySelectorAll('[data-gsap="why-card"]').length > 0) {
      ScrollTrigger.batch('[data-gsap="why-card"]', {
        start: 'top 86%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power2.out',
            overwrite: 'auto'
          })
      });
    }

    const mountainSvg = document.querySelector<SVGElement>('#mountain-draw-svg');
    if (mountainSvg) {
      const paths = mountainSvg.querySelectorAll<SVGPathElement>('path');
      paths.forEach((path) => {
        try {
          const length = path.getTotalLength();
          gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
          gsap.to(path, {
            strokeDashoffset: 0,
            duration: 2.2,
            ease: 'power2.inOut',
            scrollTrigger: {
              trigger: mountainSvg,
              start: 'top 85%',
              once: true
            }
          });
        } catch {
          // Fallback if SVG not rendered in DOM yet
        }
      });
    }

    // -------------------------------------------------------------------------
    // 10. HOW IT WORKS TIMELINE & PROGRESS BAR CONNECTOR
    // -------------------------------------------------------------------------
    if (document.querySelectorAll('[data-gsap="how-step"]').length > 0) {
      ScrollTrigger.batch('[data-gsap="how-step"]', {
        start: 'top 86%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.7,
            stagger: 0.12,
            ease: 'back.out(1.25)',
            overwrite: 'auto'
          })
      });
    }

    const progressBar = document.querySelector<HTMLElement>('#process-progress-bar');
    const timelineContainer = document.querySelector<HTMLElement>('#how-it-works-timeline');
    if (progressBar && timelineContainer) {
      gsap.to(progressBar, {
        scaleX: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: timelineContainer,
          start: 'top 75%',
          end: 'bottom 60%',
          scrub: 0.8
        }
      });
    }

    // -------------------------------------------------------------------------
    // 11. FEATURED JOBS CARDS
    // -------------------------------------------------------------------------
    if (document.querySelectorAll('[data-gsap="job-card"]').length > 0) {
      ScrollTrigger.batch('[data-gsap="job-card"]', {
        start: 'top 88%',
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            stagger: 0.1,
            ease: 'power2.out',
            overwrite: 'auto'
          })
      });
    }

    // -------------------------------------------------------------------------
    // 12. DUAL CONVERSION PILLARS (CANDIDATE & DISTRICT CLIENT)
    // -------------------------------------------------------------------------
    const candidatePillar = document.querySelector('[data-gsap="cta-candidate"]');
    if (candidatePillar) {
      gsap.to(candidatePillar, {
        autoAlpha: 1,
        x: 0,
        duration: 0.8,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: candidatePillar,
          start: 'top 86%',
          once: true
        }
      });
    }

    const clientPillar = document.querySelector('[data-gsap="cta-client"]');
    if (clientPillar) {
      gsap.to(clientPillar, {
        autoAlpha: 1,
        x: 0,
        duration: 0.8,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: clientPillar,
          start: 'top 86%',
          once: true
        }
      });
    }

    // -------------------------------------------------------------------------
    // 13. MAGNETIC CURSOR ATTRACTION ON PRIMARY ACTION CTAS
    // -------------------------------------------------------------------------
    if (window.matchMedia('(pointer: fine)').matches) {
      const magneticElements = document.querySelectorAll<HTMLElement>('[data-magnetic]');
      magneticElements.forEach((btn) => {
        btn.addEventListener('mousemove', (e) => {
          const rect = btn.getBoundingClientRect();
          const x = e.clientX - rect.left - rect.width / 2;
          const y = e.clientY - rect.top - rect.height / 2;
          gsap.to(btn, {
            x: x * 0.35,
            y: y * 0.35,
            duration: 0.3,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        });

        btn.addEventListener('mouseleave', () => {
          gsap.to(btn, {
            x: 0,
            y: 0,
            duration: 0.7,
            ease: 'elastic.out(1.2, 0.4)',
            overwrite: 'auto'
          });
        });
      });

      // -----------------------------------------------------------------------
      // 14. 3D SUBTLE CARD TILT ON HOVER (DESKTOP)
      // -----------------------------------------------------------------------
      const tiltCards = document.querySelectorAll<HTMLElement>(
        '[data-gsap="serve-card"], [data-gsap="solution-card"], [data-gsap="why-card"], [data-gsap="how-step"]'
      );
      tiltCards.forEach((card) => {
        card.style.transformStyle = 'preserve-3d';
        card.addEventListener('mousemove', (e) => {
          const rect = card.getBoundingClientRect();
          const x = e.clientX - rect.left - rect.width / 2;
          const y = e.clientY - rect.top - rect.height / 2;
          const rotX = -(y / (rect.height / 2)) * 3.5;
          const rotY = (x / (rect.width / 2)) * 3.5;
          gsap.to(card, {
            rotationX: rotX,
            rotationY: rotY,
            transformPerspective: 900,
            duration: 0.35,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        });

        card.addEventListener('mouseleave', () => {
          gsap.to(card, {
            rotationX: 0,
            rotationY: 0,
            duration: 0.55,
            ease: 'power2.out',
            overwrite: 'auto'
          });
        });
      });
    }
  });

  // Refresh ScrollTrigger after assets settle
  if (typeof window !== 'undefined') {
    window.addEventListener('load', () => {
      ScrollTrigger.refresh();
    });
  }
}

// Auto-run when DOM is ready in browser
if (typeof window !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => initGsapAnimations());
  } else {
    initGsapAnimations();
  }
}
