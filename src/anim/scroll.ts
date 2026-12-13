import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { World } from "../scene/World";

gsap.registerPlugin(ScrollTrigger);

export type ScrollAnimOptions = {
  world: World | null;
  reducedMotion: boolean;
};

export function initNav() {
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");

  if (!toggle || !nav) return;

  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    nav.classList.toggle("is-open", !open);
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    });
  });
}

export function initScrollAnims({ world, reducedMotion }: ScrollAnimOptions) {
  const year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());

  initNav();

  if (reducedMotion) {
    document.querySelectorAll(".reveal").forEach((el) => {
      (el as HTMLElement).style.opacity = "1";
      (el as HTMLElement).style.transform = "none";
    });
    return;
  }

  const heroItems = gsap.utils.toArray<HTMLElement>(".hero-copy > *");
  gsap.set(heroItems, { opacity: 0, y: 28 });

  gsap
    .timeline({ defaults: { ease: "power3.out" } })
    .to(heroItems, {
      opacity: 1,
      y: 0,
      duration: 0.85,
      stagger: 0.12,
      delay: 0.15,
    });

  const revealSelectors = [
    ".section-head",
    ".about-text",
    ".stack-list li",
    ".project-list li",
    ".contact-lead",
    ".contact-item",
  ];

  revealSelectors.forEach((selector) => {
    gsap.utils.toArray<HTMLElement>(selector).forEach((el, i) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 36 },
        {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: "power3.out",
          delay: Math.min(i * 0.06, 0.3),
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            toggleActions: "play none none none",
          },
        }
      );
    });
  });

  // Accent flash on project rows
  gsap.utils.toArray<HTMLElement>(".project-list li").forEach((el) => {
    gsap.fromTo(
      el.querySelector(".project-index"),
      { color: "#6b6560" },
      {
        color: "#c4282b",
        duration: 0.5,
        scrollTrigger: {
          trigger: el,
          start: "top 80%",
          toggleActions: "play none none reverse",
        },
      }
    );
  });

  if (world) {
    ScrollTrigger.create({
      trigger: document.body,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        world.setScrollProgress(self.progress);
      },
    });

    // Section-based EQ punch
    ["#about", "#stack", "#projects", "#contact"].forEach((id, index) => {
      const el = document.querySelector(id);
      if (!el) return;
      ScrollTrigger.create({
        trigger: el,
        start: "top 70%",
        end: "bottom 40%",
        onEnter: () => world.setScrollProgress((index + 1) / 5),
        onEnterBack: () => world.setScrollProgress(index / 5),
      });
    });
  }
}
