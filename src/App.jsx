import React, { Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { HelmetProvider } from 'react-helmet-async';
import { AnimatePresence } from './lib/motion';
import { useRef } from 'react';
import './index.css';

// Only import essential components synchronously
import Navbar from './components/Navbar';
import PageTransition from './components/PageTransition';
import MotionProvider from './components/MotionProvider';
import { SmoothScrollProvider } from './context/SmoothScrollContext';
import { lazyWithRetry } from './utils/lazyWithRetry';
import Home from './pages/Home';
import { useSmoothScroll } from './context/SmoothScrollContext';
import { trackEvent } from './utils/analytics';
import { preloadNavRoutesWhenIdle, routeImporters } from './utils/routePreload';

// Lazy load all pages for code splitting and faster initial load
const About = lazyWithRetry(routeImporters.about);
const Projects = lazyWithRetry(routeImporters.projects);
const Contact = lazyWithRetry(routeImporters.contact);
const Blog = lazyWithRetry(routeImporters.blog);
const BlogPostPage = lazyWithRetry(routeImporters.blogPost);
const Archive = lazyWithRetry(routeImporters.archive);
const PraiseFile = lazyWithRetry(routeImporters.praiseFile);
const PraiseDesk = lazyWithRetry(routeImporters.praiseDesk);

// Navigations run inside startTransition, so while the next page's code loads the current page stays
// on screen instead of the whole main area blanking to the Suspense fallback.
const routerFuture = { v7_startTransition: true, v7_relativeSplatPath: true };

class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    // Keep this in console for debugging route-level crashes
    console.error('Route render error:', error);
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.locationKey !== this.props.locationKey) {
      this.setState({ hasError: false });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center px-6">
          <div className="text-center max-w-md">
            <h2 className="text-2xl font-semibold mb-3">Something went wrong</h2>
            <p className="text-muted-foreground mb-6">
              A route failed to render. Try returning home or reloading this page.
            </p>
            <div className="flex gap-3 justify-center">
              <Link to="/" className="button-primary">Go Home</Link>
              <button type="button" className="button-secondary" onClick={() => window.location.reload()}>
                Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const RouteErrorBoundaryWithLocation = ({ children }) => {
  const location = useLocation();
  return (
    <RouteErrorBoundary locationKey={location.pathname}>
      {children}
    </RouteErrorBoundary>
  );
};

const NotFound = () => (
  <div className="min-h-[60vh] flex items-center justify-center px-6">
    <div className="text-center">
      <h2 className="text-3xl font-semibold mb-3">Page not found</h2>
      <p className="text-muted-foreground mb-6">This route does not exist.</p>
      <Link to="/" className="button-primary">Back to Home</Link>
    </div>
  </div>
);

// AnimatedRoutes component to handle page transitions
const AnimatedRoutes = () => {
  const location = useLocation();
  const { lenis } = useSmoothScroll();

  // Jump to the top once the old page has faded out, not while it is still visible.
  const scrollToTop = () => {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    else window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  };

  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={scrollToTop}>
      <Routes location={location} key={location.pathname}>
        <Route path="/" element={<PageTransition><Home /></PageTransition>} />
        <Route path="/about" element={<PageTransition><About /></PageTransition>} />
        <Route path="/projects" element={<PageTransition><Projects /></PageTransition>} />
        <Route path="/blog" element={<PageTransition><Blog /></PageTransition>} />
        <Route path="/blog/:postId" element={<PageTransition><BlogPostPage /></PageTransition>} />
        <Route path="/contact" element={<PageTransition><Contact /></PageTransition>} />
        <Route path="/archive" element={<PageTransition><Archive /></PageTransition>} />
        <Route path="/archive/:year/:slug" element={<PageTransition><Archive /></PageTransition>} />
        {/* Unlisted: nothing links here, and functions/_middleware.js marks it noindex. */}
        <Route path="/praise-file" element={<PageTransition><PraiseFile /></PageTransition>} />
        <Route path="/praise-file/desk" element={<PageTransition><PraiseDesk /></PageTransition>} />
        <Route path="*" element={<PageTransition><NotFound /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
};

const getPageNameFromPath = (pathname) => {
  if (pathname === '/') return 'home';
  if (pathname === '/about') return 'about';
  if (pathname === '/projects') return 'projects';
  if (pathname === '/blog') return 'blog';
  if (pathname.startsWith('/blog/')) return 'blog_post';
  if (pathname === '/contact') return 'contact';
  if (pathname.startsWith('/archive')) return 'archive';
  if (pathname.startsWith('/praise-file')) return 'praise_file';
  return 'other';
};

const RouteAnalytics = () => {
  const location = useLocation();
  const lastTrackedPathRef = useRef(null);

  useEffect(() => {
    const fullPath = `${location.pathname}${location.search}`;
    if (lastTrackedPathRef.current === fullPath) return;

    trackEvent('page_viewed', {
      page_name: getPageNameFromPath(location.pathname),
      path: location.pathname,
      title: document.title || '',
    });
    lastTrackedPathRef.current = fullPath;
  }, [location.pathname, location.search]);

  return null;
};

// The build pre-renders the homepage with a StaticRouter (src/entry-prerender.jsx).
function App({ Router = BrowserRouter, routerProps, helmetContext }) {
  // Theme initialization
  useEffect(() => {
    const initTheme = () => {
      const savedTheme = localStorage.getItem('theme');
      const theme = savedTheme === 'light' ? 'light' : 'dark';

      document.documentElement.classList.toggle('dark', theme === 'dark');
      document.documentElement.style.colorScheme = theme;
    };

    initTheme();
    preloadNavRoutesWhenIdle();
  }, []);

  return (
    <HelmetProvider context={helmetContext}>
      <MotionProvider>
        <Router future={routerFuture} {...routerProps}>
          <SmoothScrollProvider>
            <div className="min-h-screen bg-background">
              <Navbar />
              <main className="relative">
                <RouteErrorBoundaryWithLocation>
                  <Suspense fallback={null}>
                    <RouteAnalytics />
                    <AnimatedRoutes />
                  </Suspense>
                </RouteErrorBoundaryWithLocation>
              </main>
            </div>
          </SmoothScrollProvider>
        </Router>
      </MotionProvider>
    </HelmetProvider>
  );
}

export default App;
