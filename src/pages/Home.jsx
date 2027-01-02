import { motion, AnimatePresence } from '../lib/motion';
import {
  duration,
  entrance,
  stagger
} from '../utils/motionSettings';
import { useMotionSafe } from '../utils/useMotionSafe';
import { cardMotion, motionTransition, sequenceDelay } from '../utils/motionContract';
import { Link } from 'react-router-dom';
import { Suspense, memo, useCallback, useMemo, useState, useEffect, useRef } from 'react';
import { useIntersectionObserver } from '../utils/usePerformanceHooks';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import SEOHead from '../components/SEOHead';
import { Icon } from '../components/Icon';
import { HoverPreviewProvider, HoverPreviewLink } from '../components/HoverPreview';
import Waves from '../components/Waves/Waves';
import ArchiveSticker from '../components/ArchiveSticker';
import SparkleIllustration from '../components/SparkleIllustration';
import HeroHighlightLine from '../components/HeroHighlightLine';
import MagnetLines from '../components/MagnetLines';
import { trackEvent } from '../utils/analytics';
import { lazyWithRetry } from '../utils/lazyWithRetry';
import { routeImporters } from '../utils/routePreload';

const MotionLink = motion.create(Link);
const ProjectDialog = lazyWithRetry(() => routeImporters.projects().then((page) => ({ default: page.ProjectDialog })));

// Lazy load heavy components for better performance

// Optimized project card with intersection observer and image loading
const ProjectCard = memo(({ project, motionSafe, isVisible, onOpen }) => {
  const divRef = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const cardVariants = cardMotion.itemVariants;

  const handleMouseMove = (e) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleMouseEnter = () => setOpacity(1);
  const handleMouseLeave = () => setOpacity(0);


  return (
    <motion.div
      ref={divRef}
      className="group relative flex flex-col h-full p-[1px] rounded-xl overflow-hidden cursor-pointer shadow-sm hover:shadow-md transition-shadow"
      variants={cardVariants}
      whileHover={motionSafe ? cardMotion.hover : undefined}
      whileTap={motionSafe ? cardMotion.press : undefined}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      layout
    >
      {/* Spotlight Border Layer */}
      <div 
        className="absolute inset-0 z-0 transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(600px circle at ${position.x}px ${position.y}px, hsl(var(--primary) / 0.15), transparent 40%)`
        }}
      />
      
      {/* Main Content Card Wrapper */}
      <div className="metal-edge relative z-10 flex flex-col h-full bg-card/60 backdrop-blur-md border rounded-[11px] overflow-hidden hover:bg-card/80 transition-colors">
        <button
          type="button"
          onClick={(event) => onOpen(project, event.detail > 0)}
          aria-label={`View ${project.title} project details`}
          aria-haspopup="dialog"
          className="absolute inset-0 z-10 cursor-pointer rounded-[11px] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
        />
        {/* Image Container */}
        <div className="relative aspect-video overflow-hidden shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]">
        <img
          src={project.image}
          alt={project.title}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        
        {/* Overlay Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60" />

        {/* Top ID Badge */}
        <div className="absolute top-3 left-3">
          <span className="bg-background/90 backdrop-blur text-[10px] font-mono font-bold tracking-wider px-2 py-1 rounded border border-border/50 text-foreground shadow-sm">
            {project.id}
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-grow p-5">
        <div className="flex-grow">
          <h3 className="text-lg font-bold mb-2 text-foreground leading-tight group-hover:text-primary transition-colors duration-200">
            {project.title}
          </h3>

          {project.description && (
            <p className="text-sm text-muted-foreground mb-4 line-clamp-2 leading-relaxed">
              {project.description}
            </p>
          )}
        </div>

        {/* Tech Stack */}
        <div className="flex flex-wrap gap-1.5 mb-5">
          {project.tags.slice(0, 3).map((tag) => (
            <span 
              key={`${project.id}-${tag}`} 
              className="px-2 py-0.5 rounded text-[10px] font-mono text-muted-foreground bg-muted/30 border border-border/30"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Actions Footer */}
        <div className="flex items-center gap-3 pt-4 mt-auto border-t border-border/30 relative z-20 pointer-events-none [&>a]:pointer-events-auto">
          {project.liveUrl && (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                trackEvent('featured_project_link_clicked', {
                  link_type: 'live_demo',
                  project_id: project.id,
                  project_title: project.title,
                  link_url: project.liveUrl,
                });
              }}
              className="flex items-center justify-center w-8 h-8 rounded-full bg-background border border-border/50 text-muted-foreground hover:text-primary hover:border-primary/30 transition-all duration-200 hover:scale-110"
              title="Live Demo"
            >
              <Icon icon="tabler:external-link" className="w-4 h-4" />
            </a>
          )}
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                e.stopPropagation();
                trackEvent('featured_project_link_clicked', {
                  link_type: 'source_code',
                  project_id: project.id,
                  project_title: project.title,
                  link_url: project.githubUrl,
                });
              }}
              className="flex items-center justify-center w-8 h-8 rounded-full bg-background border border-border/50 text-muted-foreground hover:text-foreground hover:border-foreground/30 transition-all duration-200 hover:scale-110"
              title="Source Code"
            >
              <Icon icon="tabler:brand-github" className="w-4 h-4" />
            </a>
          )}
        </div>
      </div>
      </div>
    </motion.div>
  );
});

ProjectCard.displayName = 'ProjectCard';

// Ultra-fast skill tag with reduced animations
// Skills data with icons and brand colors
const EMAIL = 'hi@hari.works';

const skillsData = [
  { name: "React", icon: "simple-icons:react", color: "#61DAFB" },
  { name: "TypeScript", icon: "simple-icons:typescript", color: "#3178C6" },
  { name: "Python", icon: "simple-icons:python", color: "#3776AB" },
  { name: "JavaScript", icon: "simple-icons:javascript", color: "#F7DF1E" },
  { name: "Vue", icon: "simple-icons:vuedotjs", color: "#4FC08D" },
  { name: "Node.js", icon: "simple-icons:nodedotjs", color: "#339933" },
  { name: "FastAPI", icon: "simple-icons:fastapi", color: "#009688" },
  { name: "Tailwind", icon: "simple-icons:tailwindcss", color: "#06B6D4" },
];

const skillHover = {
  scale: 1.03,
  y: -2,
  transition: { duration: duration.instant / 1000 }
};

// The chips' entrance is the CSS enter-pop, staggered like sequenceDelay, so it plays from first paint.
const SkillTag = memo(({ skill, index }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <motion.span
      className="enter-pop skill-tag inline-flex items-center gap-1.5 cursor-default"
      whileHover={skillHover}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        '--enter-delay': `${sequenceDelay(index) * 1000}ms`,
        borderColor: isHovered ? `${skill.color}50` : undefined,
      }}
    >
      <Icon
        icon={skill.icon}
        className="w-3.5 h-3.5 transition-colors duration-200"
        style={{ color: isHovered ? skill.color : undefined, opacity: isHovered ? 1 : 0.6 }}
      />
      {skill.name}
    </motion.span>
  );
});

SkillTag.displayName = 'SkillTag';

// Experience item with spotlight effect and card-wide click
const ExperienceItem = memo(({ item, index, isVisible, isCurrent }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const divRef = useRef(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  const handleMouseEnter = () => setOpacity(1);
  const handleMouseLeave = () => setOpacity(0);

  return (
    <motion.div
      className="pb-6 last:pb-0"
      initial={entrance.fadeUp.initial}
      animate={isVisible ? entrance.fadeUp.animate : entrance.fadeUp.initial}
      transition={{
        duration: 0.6,
        delay: sequenceDelay(index),
        ease: [0.21, 0.47, 0.32, 0.98]
      }}
    >
      <div 
        ref={divRef}
        onClick={() => item.details && setIsExpanded(!isExpanded)}
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className={`experience-shell relative rounded-xl p-0.5 overflow-hidden transition-all duration-300 ${item.details ? 'cursor-pointer' : ''}`}
      >
        {/* Spotlight Border Layer */}
        <div 
          className="absolute inset-0 z-0 transition-opacity duration-300"
          style={{
            opacity,
            background: `radial-gradient(600px circle at ${position.x}px ${position.y}px, hsl(var(--primary) / 0.15), transparent 40%)`
          }}
        />
        
        {/* Main Content Card */}
        <div className={`metal-edge experience-card ${isExpanded ? 'experience-active' : ''} relative z-10 bg-card/80 backdrop-blur-sm rounded-[10px] border p-5 h-full transition-colors hover:bg-card/90`}>
          <div className="flex items-start justify-between gap-4">
            {/* Left: Title + Company */}
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold text-foreground leading-[1.25] pb-[0.05em]">{item.title}</p>
                {isCurrent && <span className="experience-current-label metal-sheen hidden rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider sm:inline-block">Current</span>}
              </div>
              <div className="mt-0.5">
                <span className="text-muted-foreground/60 text-sm">at </span>
                <span onClick={(e) => e.stopPropagation()}>
                  <HoverPreviewLink previewKey={item.companyKey}>
                    {item.company}
                  </HoverPreviewLink>
                </span>
              </div>
            </div>

            {/* Right: Date + Current label on mobile */}
            <div className="flex flex-col items-end shrink-0 pt-0.5 gap-1">
              <span className="text-xs text-muted-foreground">{item.date}</span>
              {isCurrent && <span className="experience-current-label metal-sheen rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider sm:hidden">Current</span>}
            </div>
          </div>

          {/* Collapsible details */}
          {item.details && (
            <>
              <div className="mt-3 flex items-center justify-between">
                <button
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground group-hover:text-primary transition-colors"
                  // Button is visual only now since card handles click, but kept for accessibility/semantics
                  type="button"
                >
                  <Icon
                    icon={isExpanded ? "tabler:chevron-up" : "tabler:chevron-down"}
                    className="w-3.5 h-3.5"
                  />
                  <span>{isExpanded ? 'Less' : 'Details'}</span>
                </button>
              </div>
              
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: duration.standard / 1000, ease: "easeOut" }}
                    className="overflow-hidden"
                  >
                    <div className="mt-3 pt-3 border-t border-border/30 space-y-2" onClick={(e) => e.stopPropagation()}>
                      {item.details.map((detail) => (
                        <div key={detail.text} className="text-sm text-muted-foreground">
                          <span>{detail.text}</span>
                          {detail.linkText && (
                            <>
                              {' — '}
                              <HoverPreviewLink previewKey={detail.previewKey}>
                                {detail.linkText}
                              </HoverPreviewLink>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
});

ExperienceItem.displayName = 'ExperienceItem';

const Home = memo(() => {
  const motionSafe = useMotionSafe();
  const { lenis } = useSmoothScroll();

  // Use optimized intersection observer hooks
  const [heroRef] = useIntersectionObserver({ threshold: 0.1 });
  const [projectsRef, projectsVisible] = useIntersectionObserver({ threshold: 0.1 });
  const [experienceRef, experienceVisible] = useIntersectionObserver({ threshold: 0.1 });
  const experienceContentRef = useRef(null);
  const projectsContentRef = useRef(null);
  // Read the theme on the first client render so the waves' first frame has the right colour. The
  // pre-render has no document; the colour only reaches the canvas, so hydration is unaffected.
  const [isDarkMode, setIsDarkMode] = useState(
    () => typeof document !== 'undefined' && document.documentElement.classList.contains('dark'),
  );

  const heroCardRef = useRef(null);
  const emailPopoverRef = useRef(null);
  const emailTriggerRef = useRef(null);
  const emailMouseHoveringRef = useRef(false);
  const [emailPopoverOpen, setEmailPopoverOpen] = useState(false);
  const [copyStatus, setCopyStatus] = useState('idle');

  const closeEmailPopover = useCallback((restoreFocus = false) => {
    emailMouseHoveringRef.current = false;
    setEmailPopoverOpen(false);
    setCopyStatus('idle');
    if (restoreFocus) emailTriggerRef.current?.focus();
  }, []);

  const toggleEmailPopover = () => {
    setCopyStatus('idle');
    setEmailPopoverOpen((open) => emailMouseHoveringRef.current || !open);
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('error');
    }
  };

  useEffect(() => {
    if (!emailPopoverOpen) return undefined;

    const close = (event) => {
      if (event.type === 'keydown' && event.key !== 'Escape') return;
      if (event.type === 'pointerdown' && emailPopoverRef.current?.contains(event.target)) return;
      closeEmailPopover(event.type === 'keydown');
    };

    window.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close);
    return () => {
      window.removeEventListener('pointerdown', close);
      window.removeEventListener('keydown', close);
    };
  }, [closeEmailPopover, emailPopoverOpen]);

  useEffect(() => {
    const checkDarkMode = () => {
      const isDark = document.documentElement.classList.contains('dark');
      setIsDarkMode(isDark);
    };

    checkDarkMode();

    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class']
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

    const computeReveal = (element) => {
      if (!element) return 1;
      const rect = element.getBoundingClientRect();
      const start = window.innerHeight * 0.98;
      const end = window.innerHeight * 0.45;
      return clamp((start - rect.top) / (start - end), 0, 1);
    };

    const updateReveal = () => {
      [experienceContentRef.current, projectsContentRef.current].forEach((element) => {
        if (!element) return;
        const reveal = computeReveal(element);
        element.style.transform = `translate3d(0, ${(1 - reveal) * 14}px, 0)`;
        element.style.opacity = `${0.9 + reveal * 0.1}`;
      });
    };

    updateReveal();

    if (lenis?.on) {
      lenis.on('scroll', updateReveal);
    } else {
      window.addEventListener('scroll', updateReveal, { passive: true });
    }
    window.addEventListener('resize', updateReveal);

    return () => {
      if (lenis?.off) {
        lenis.off('scroll', updateReveal);
      } else {
        window.removeEventListener('scroll', updateReveal);
      }
      window.removeEventListener('resize', updateReveal);
    };
  }, [lenis]);

  const revealStyle = {
    transition: 'transform 140ms linear, opacity 140ms linear',
  };

  // Memoize section visibility for performance
  const sectionsVisible = useMemo(() => ({
    hero: true,
    projects: projectsVisible,
    experience: experienceVisible
  }), [projectsVisible, experienceVisible]);

  // The hero copy rises in with the CSS enter-rise, 30ms apart like stagger.quick, so it moves from
  // the pre-rendered first paint. It doesn't fade: it is the page's largest paint, and text that
  // starts at opacity 0 only counts once the fade has begun.
  const riseDelay = (index) => ({ '--enter-delay': `${index * stagger.quick.staggerChildren * 1000}ms` });

  const skills = skillsData;
  const memoizedProjects = featuredProjects;
  const [openedProject, setOpenedProject] = useState(null);
  const openProject = useCallback((project, animate) => {
    setOpenedProject({ id: project.id, animate });
    trackEvent('project_modal_opened', { project_id: project.id, project_title: project.title, source: 'home_featured' });
  }, []);
  const repeatedSkills = useMemo(
    () =>
      Array.from({ length: 4 }).flatMap((_, cycle) =>
        skills.map((skill, skillIndex) => ({
          ...skill,
          marqueeKey: `${cycle}-${skill.name}`,
          baseIndex: skillIndex,
        })),
      ),
    [skills],
  );
  return (
    <>
      <SEOHead
        title="Harikrishnan V K | Full-Stack Developer Portfolio"
        description="Explore my portfolio showcasing modern web applications built with React, Node.js, and cutting-edge technologies. Full-stack developer passionate about creating exceptional user experiences."
        url="/"
      />
      <div className="pt-6 sm:pt-10 md:pt-10 pb-20 overflow-hidden relative">
        {/* Waves Background - hero section only */}
        <div ref={heroRef} className="mb-0 relative overflow-hidden">
          {/* Hero content container */}
          <div className="content-container relative">
            {/* Decorative Elements with conditional loading */}
            <motion.div
              className="absolute -right-10 top-20 opacity-80 z-10 hidden md:block"
              initial={false}
              animate={{ opacity: 0.8 }}
              transition={{ delay: sequenceDelay(1), duration: duration.standard / 1000, ease: motionTransition.componentEnter.ease }}
            >
              <SparkleIllustration className="transform rotate-12" size={24} />
            </motion.div>

            <motion.div
              ref={heroCardRef}
              className="surface-shadow relative mb-4 overflow-hidden rounded-xl sm:mb-16 sm:rounded-2xl xl:mx-auto xl:max-w-5xl"
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: duration.moderate / 1000, ease: motionTransition.componentEnter.ease }}
            >
              <div className="metal-hero-frame relative block w-full">
              <div className="hero-surface relative z-10 h-full w-full overflow-hidden rounded-xl bg-background/45 py-4 pl-4 pr-2 backdrop-blur-md sm:rounded-2xl sm:p-6 md:p-10">
              {/* The text colour is the waves' SVG snapshot colour; keep it in step with lineColor below. */}
              <div className="absolute inset-0 -z-10 pointer-events-none select-none text-black/5 dark:text-white/[0.06]">
                <Waves
                  lineColor={isDarkMode ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.05)'}
                  backgroundColor="transparent"
                  waveSpeedX={0.012}
                  waveSpeedY={0.006}
                  waveAmpX={35}
                  waveAmpY={22}
                  xGap={16}
                  yGap={26}
                />
              </div>

              <HeroHighlightLine />

              <div className="relative pl-1 py-3 sm:p-6 md:p-10 flex flex-col items-start justify-center text-left">
                {/* Conditional MagnetLines for better performance */}
                {sectionsVisible.hero && (
                  <div className="absolute inset-0 -z-10 opacity-60 hidden md:block">
                    <MagnetLines
                      rows={8}
                      columns={8}
                      containerSize="100%"
                      lineColor="hsl(var(--primary) / 0.06)"
                      lineWidth="0.2vmin"
                      lineHeight="2.5vmin"
                      baseAngle={-15}
                    />
                  </div>
                )}

                <HoverPreviewProvider data={heroPreviews} preloadImages={false}>
                <div className="w-full">
                  {sectionsVisible.hero && (
                    <motion.div
                      className="relative mb-4"
                      initial={false}
                      animate={{ opacity: 1 }}
                      transition={{ duration: duration.standard / 1000, delay: sequenceDelay(1), ease: motionTransition.componentEnter.ease }}
                    >
                      <SparkleIllustration className="text-primary absolute -left-7 top-1 hidden sm:block" size={20} />
                      <span className="mb-1 block text-sm font-medium text-muted-foreground sm:text-base md:text-lg">
                        Hello, I am
                      </span>
                      <h1
                        className="w-full pb-[0.08em] font-bold leading-[1.12] tracking-tighter font-display"
                        style={{ fontSize: 'clamp(1.5rem, 7vw, 4rem)' }}
                      >
                        HARIKRISHNAN
                      </h1>
                      <div aria-hidden="true" className="hero-silver-line metal-sheen mt-2 h-1 w-16 rounded-full sm:w-20" />
                    </motion.div>
                  )}

                  <p style={riseDelay(0)} className="enter-rise max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                    I’m a software developer based in India.
                  </p>

                  <p style={riseDelay(0)} className="enter-rise mt-2 max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                    I build{' '}
                    <Link to="/projects" className="hero-link">
                      projects
                    </Link> I wish existed, including little tools for everyday problems. You can send me an
                    {' '}<span
                      ref={emailPopoverRef}
                      className="relative inline-block whitespace-nowrap"
                      onPointerEnter={(event) => {
                        if (event.pointerType === 'mouse') {
                          emailMouseHoveringRef.current = true;
                          setEmailPopoverOpen(true);
                        }
                      }}
                      onPointerLeave={(event) => {
                        if (event.pointerType === 'mouse') closeEmailPopover();
                      }}
                      onBlur={(event) => {
                        if (!event.currentTarget.contains(event.relatedTarget)) closeEmailPopover();
                      }}
                    >
                      <button
                        ref={emailTriggerRef}
                        type="button"
                        className="hero-link"
                        aria-expanded={emailPopoverOpen}
                        aria-controls="hero-email-actions"
                        onClick={toggleEmailPopover}
                      >
                        email
                      </button>
                      {emailPopoverOpen && (
                        <motion.span
                          id="hero-email-actions"
                          role="group"
                          aria-label="Email actions"
                          className="absolute bottom-full left-0 z-30 pb-2"
                          initial={motionSafe ? { opacity: 0, y: 5, scale: 0.96 } : false}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.16, ease: [0.215, 0.61, 0.355, 1] }}
                        >
                          <span className="block overflow-hidden rounded-xl border border-border/60 bg-popover/95 shadow-lg backdrop-blur-md">
                            <code className="block border-b border-border/50 px-3 py-2 text-xs text-muted-foreground">
                              {EMAIL}
                            </code>
                            <span className="flex gap-1 p-1">
                              <button
                                type="button"
                                onClick={copyEmail}
                                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold text-foreground hover:bg-muted/70 active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                              >
                                <Icon icon={copyStatus === 'copied' ? 'hugeicons:tick-02' : 'hugeicons:copy-01'} className="size-3.5" />
                                {copyStatus === 'copied' ? 'Copied' : copyStatus === 'error' ? 'Retry' : 'Copy'}
                              </button>
                              <a
                                href={`mailto:${EMAIL}`}
                                onClick={() => closeEmailPopover()}
                                className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-semibold text-foreground hover:bg-muted/70 active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                              >
                                <Icon icon="hugeicons:sent" className="size-3.5" />
                                Send
                              </a>
                            </span>
                          </span>
                          <span className="sr-only" aria-live="polite">
                            {copyStatus === 'copied' && 'Email copied to clipboard.'}
                            {copyStatus === 'error' && 'Could not copy email.'}
                          </span>
                        </motion.span>
                      )}
                    </span> or find my open source projects on
                    {' '}<a href="https://github.com/hk-vk" target="_blank" rel="noopener noreferrer">
                      <HoverPreviewLink previewKey="github" className="hero-link">
                        GitHub
                      </HoverPreviewLink>
                    </a>.
                  </p>
                  <div style={riseDelay(2)} className="enter-rise mt-4 text-base leading-relaxed sm:mt-6 sm:text-lg lg:flex lg:items-center lg:gap-2">
                    <p className="text-muted-foreground">I’ve rebuilt this site a few times.</p>
                    <MotionLink to="/archive" initial="rest" animate="rest" whileHover={motionSafe ? 'hover' : undefined} whileFocus={motionSafe ? 'hover' : undefined} className="group -mt-1 inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-md lg:mt-0 text-foreground/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring">
                      <span className="hero-link whitespace-nowrap">Browse earlier versions</span>
                      <ArchiveSticker />
                    </MotionLink>
                  </div>

                  <div style={riseDelay(3)} className="enter-rise mt-5 w-full sm:mt-10">
                    <h3 className="text-xs sm:text-sm uppercase tracking-widest mb-2 sm:mb-3 text-left text-muted-foreground">Skills</h3>
                    <div className="skill-row sm:hidden">
                      <div className="skill-marquee-track">
                        {repeatedSkills.map((skill) => (
                          <SkillTag
                            key={skill.marqueeKey}
                            skill={skill}
                            index={skill.baseIndex}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="skill-marquee hidden sm:block">
                      <div className="skill-marquee-track">
                        {repeatedSkills.map((skill) => (
                          <SkillTag
                            key={skill.marqueeKey}
                            skill={skill}
                            index={skill.baseIndex}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                </HoverPreviewProvider>
              </div>
              </div>
              </div>
            </motion.div>

          </div>
        </div>

        {/* Experience Section */}
        <div ref={experienceRef} className="pb-12 pt-6 sm:py-12 md:py-16">
          <div ref={experienceContentRef} className="content-container xl:max-w-[1088px]" style={revealStyle}>
            <motion.div
              className="mb-8 flex items-center"
              initial={{ opacity: 0, y: 6 }}
              animate={sectionsVisible.experience ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: duration.moderate / 1000, ease: motionTransition.componentEnter.ease }}
            >
              <SparkleIllustration className="text-primary mr-3 shrink-0" size={20} />
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold font-display tracking-tight leading-[1.12] pb-[0.08em]">EXPERIENCE</h2>
            </motion.div>

            <HoverPreviewProvider data={companyPreviews} preloadImages={false}>
              <div className="space-y-3">
                {experienceItems.map((item, idx) => (
                  <ExperienceItem
                    key={item.title}
                    item={item}
                    index={idx}
                    isVisible={sectionsVisible.experience}
                    isCurrent={idx === 0}
                  />
                ))}
              </div>
            </HoverPreviewProvider>
          </div>
        </div>
        {/* Projects Preview Section */}
        <div ref={projectsRef} className="mb-12">
          <div ref={projectsContentRef} className="content-container mt-4 xl:max-w-[1088px]" style={revealStyle}>
            <motion.div
              className="mb-10 md:mb-12 flex items-center"
              initial={{ opacity: 0, y: 6 }}
              animate={sectionsVisible.projects ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: duration.moderate / 1000, ease: motionTransition.componentEnter.ease }}
            >
              <SparkleIllustration className="text-primary mr-3 shrink-0" size={20} />
              <div>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight leading-[1.12] pb-[0.08em]">FEATURED PROJECTS</h2>
              </div>
            </motion.div>

            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8"
              variants={cardMotion.gridVariants}
              initial="hidden"
              animate={sectionsVisible.projects ? "visible" : "hidden"}
            >
              {memoizedProjects.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  motionSafe={motionSafe}
                  isVisible={sectionsVisible.projects}
                  onOpen={openProject}
                />
              ))}
            </motion.div>

            <motion.div
              className="mt-12 text-center"
              initial={{ opacity: 0, y: 15 }}
              animate={sectionsVisible.projects ? { opacity: 1, y: 0 } : {}}
              transition={{ delay: sequenceDelay(1), duration: duration.standard / 1000, ease: motionTransition.componentEnter.ease }}
            >
              <Link
                to="/projects"
                onClick={() =>
                  trackEvent('home_view_all_projects_clicked', {
                    from_path: window.location.pathname,
                  })
                }
                className="metal-cta metal-sheen inline-flex items-center rounded-full px-5 py-2.5 text-sm font-semibold text-foreground transition-transform duration-150 active:scale-[0.97] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring group"
              >
                View All Projects
                <svg
                  className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform duration-150"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </Link>
            </motion.div>
          </div>
        </div>
      </div>

      {openedProject && (
        <Suspense fallback={null}>
          <ProjectDialog initialId={openedProject.id} animateOpen={openedProject.animate} onClose={() => setOpenedProject(null)} />
        </Suspense>
      )}
    </>
  );
});

Home.displayName = 'Home';

// Sample data
const R2_BASE_URL = 'https://pub-cb8a9661c7ce4889b03ae3b69d7df50f.r2.dev';

const featuredProjects = [
  {
    id: '01',
    title: 'ByTheTime',
    description: 'Write a letter to your future self or someone you love, and choose the day it opens.',
    tags: ['React', 'Cloudflare', 'AWS', 'TypeScript', 'Encryption'],
    image: '/projects/images/bythetime.webp',
    liveUrl: 'https://bythetime.app',
  },
  {
    id: '02',
    title: 'Unabridged',
    description: 'A fast, native player for your Audible and Audiobookshelf books on Mac, Windows, Linux and Android.',
    tags: ['Rust', 'GPUI', 'Kotlin', 'Audible', 'Open Source'],
    image: '/projects/images/unabridged.webp',
    liveUrl: 'https://unabridged.cc',
    githubUrl: 'https://github.com/hk-vk/unabridged',
  },
  {
    id: '03',
    title: 'BadgeBar',
    description: 'A macOS menu bar app that shows Dock badge counts, one icon per app. Hide the Dock, keep the badges.',
    tags: ['Swift', 'AppKit', 'macOS', 'Menu Bar', 'Homebrew'],
    image: '/projects/images/badgebar.png',
    liveUrl: 'https://badgebar.hari.works',
    githubUrl: 'https://github.com/hk-vk/badgebar',
  },
  {
    id: '04',
    title: 'TXTSKILLS',
    description: 'Convert any llms.txt documentation into installable skills for AI agents like Claude Code, Cursor, Windsurf, and Copilot.',
    tags: ['Next.js', 'TypeScript', 'Cloudflare', 'AI Agents', 'Developer Tooling'],
    image: 'https://pub-cb8a9661c7ce4889b03ae3b69d7df50f.r2.dev/Screenshot%20from%202026-02-14%2023-14-57.png',
    liveUrl: 'https://txtskills.hari.works/',
    githubUrl: 'https://github.com/hk-vk/txtskills',
  },
  {
    id: '05',
    title: 'Git Talks',
    description: 'Turn any GitHub repository into an AI-generated podcast episode that explains architecture, design decisions, and code.',
    tags: ['AI', 'GitHub', 'Podcast', 'Code Analysis', 'TTS'],
    image: 'https://pub-cb8a9661c7ce4889b03ae3b69d7df50f.r2.dev/199shots_so%20(1).png',
    liveUrl: 'https://gittalks.vercel.app',
    githubUrl: 'https://github.com/hk-vk/gittalks',
  },
  {
    id: '06',
    title: 'CodexPilot',
    description: 'A fork of Codex CLI for using Codex models through your GitHub Copilot subscription.',
    tags: ['Rust', 'CLI', 'GitHub Copilot', 'OpenAI', 'Developer Tooling'],
    image: 'https://repository-images.githubusercontent.com/1200509020/64db259f-1b41-4887-b4bc-257f45696fc1',
    githubUrl: 'https://github.com/hk-vk/codexpilot',
  },
];

// Preview data for hover effect on links
const companyPreviews = {
  comini: {
    image: `${R2_BASE_URL}/Image-Editor.png`,
    title: 'Comini Learning',
    subtitle: 'Play-based microschool in Mumbai for ages 2-13',
  },
  labComini: {
    image: 'https://lab.comini.in/social-media-assets/bake-store-default.png',
    title: 'Comini Lab',
    subtitle: 'Hands-on learning games for children',
    url: 'https://lab.comini.in/',
  },
  tryRipples: {
    image: '/images/tryripples-preview.png',
    title: 'Try Ripples',
    subtitle: 'Math learning platform for children',
    url: 'https://tryripples.comini.in/',
  },
};

const heroPreviews = {
  github: {
    image: '/images/previews/github-light.png',
    darkImage: '/images/previews/github-dark.webp',
    imageFit: 'contain',
    title: 'hk-vk on GitHub',
    subtitle: 'My repositories and open-source projects',
    url: 'https://github.com/hk-vk',
    sponsorUrl: 'https://github.com/sponsors/hk-vk',
  },
};


const experienceItems = [
  {
    date: 'Aug 2025 - Present',
    title: 'Software Engineer',
    company: 'Comini Learning',
    companyKey: 'comini',
    details: [
      {
        text: 'Building end-to-end interactive learning games for children',
        linkText: 'Comini Lab',
        previewKey: 'labComini',
      },
    ],
  },
  {
    date: 'May 2025 - Jul 2025',
    title: 'Software Engineering Intern',
    company: 'Comini Learning',
    companyKey: 'comini',
    details: [
      {
        text: 'Worked on games and worksheets for child learning on our math learning platform',
        linkText: 'Ripples',
        previewKey: 'tryRipples',
      },
    ],
  },
];

export default Home;
