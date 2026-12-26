// One importer per lazily loaded page. App.jsx builds its lazy routes from these, and the navbar
// calls preloadRoute on hover/focus/touch so the page's code is usually loaded before the click.
export const routeImporters = {
  about: () => import('../pages/About'),
  projects: () => import('../pages/Projects'),
  contact: () => import('../pages/Contact'),
  blog: () => import('../pages/Blog'),
  blogPost: () => import('../pages/BlogPostPage'),
  archive: () => import('../pages/Archive'),
  praiseFile: () => import('../pages/PraiseFile'),
  praiseDesk: () => import('../pages/PraiseDesk'),
};

const pathToRoute = {
  '/about': 'about',
  '/projects': 'projects',
  '/contact': 'contact',
  '/blog': 'blog',
  '/archive': 'archive',
};

const started = new Set();

export const preloadRoute = (path) => {
  const route = pathToRoute[path];
  if (!route || started.has(route)) return;
  started.add(route);
  routeImporters[route]().catch(() => started.delete(route));
};

// Fetch the navbar's pages once the current page has settled, so the first click never waits.
export const preloadNavRoutesWhenIdle = () => {
  if (typeof window === 'undefined') return;
  const run = () => ['/projects', '/blog', '/contact'].forEach(preloadRoute);
  const schedule = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(run, { timeout: 3000 });
    else window.setTimeout(run, 1500);
  };
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
};
