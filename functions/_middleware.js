// Social crawlers need metadata in the response HTML, before React runs.
const crawler = /Twitterbot|facebookexternalhit|Facebot|LinkedInBot|Pinterest|Slackbot|vkShare|W3C_Validator|WhatsApp|Telegram|Discord|Skype/i;
const escapeHtml = (value) => value.replace(/[&<>"']/g, (character) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const pages = {
  '/': ['Harikrishnan V K | Full-Stack Developer Portfolio', 'Projects, writing, and earlier versions of hari.works. A personal site by full-stack developer Harikrishnan V K.'],
  '/about': ['About | Harikrishnan V K', 'About Harikrishnan V K, a full-stack developer building web apps and developer tools.'],
  '/projects': ['Projects | Harikrishnan V K', 'Web apps, developer tools, and things I built to solve everyday problems.'],
  '/contact': ['Contact | Harikrishnan V K', 'Get in touch with Harikrishnan V K about a project or collaboration.'],
  '/blog': ['Blog | Harikrishnan V K', 'Notes on web development, programming, and the things I build.'],
  '/archive': ['Archive | Harikrishnan V K', 'Browse earlier versions of hari.works.'],
  '/praise-file': ['Praise file | Harikrishnan V K', 'Nice things people have said about the things I make.', '/social/praise-file-og-v1.jpg'],
};

// dist/index.html carries the pre-rendered homepage (scripts/prerender.mjs). Other app routes get the
// empty shell, or React would try to hydrate the homepage markup as a different page.
const serveShell = (request, url, env) => {
  const path = url.pathname.replace(/\/$/, '') || '/';
  if (path === '/' || path.startsWith('/api/') || /\.[a-z0-9]+$/i.test(path)) return null;
  if (!(request.headers.get('accept') || '').includes('text/html')) return null;
  // Pages serves shell.html at /shell (it drops the extension).
  return env.ASSETS.fetch(new URL('/shell', url.origin), { method: request.method });
};

// The praise file is unlisted. Search engines must be able to read this header, so it isn't in robots.txt.
const unlisted = /^\/praise-file(\/|$)/;
const noindex = { 'X-Robots-Tag': 'noindex, nofollow' };
const serveUnlisted = async (request, url, env) => {
  const shell = await env.ASSETS.fetch(new URL('/shell', url.origin), { method: request.method });
  const response = new Response(shell.body, shell);
  response.headers.set('X-Robots-Tag', noindex['X-Robots-Tag']);
  return response;
};

export async function onRequest({ request, next, env }) {
  if (!['GET', 'HEAD'].includes(request.method)) return next();
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/$/, '') || '/';
  const isCrawler = crawler.test(request.headers.get('user-agent') || '');
  // Link previews still get the praise file's card; its desk has none.
  if (unlisted.test(path) && !(isCrawler && pages[path])) return serveUnlisted(request, url, env);
  if (!isCrawler) return (await serveShell(request, url, env)) ?? next();

  let page = pages[path];
  let type = 'website';
  if (!page && /^\/blog\/[^/]+$/.test(path)) {
    page = ['Blog post | Harikrishnan V K', 'Notes on web development, programming, and the things I build.'];
    type = 'article';
  }
  if (!page && /^\/archive\/[^/]+\/[^/]+$/.test(path)) page = pages['/archive'];
  // Assets and API requests must reach their own handlers, even for bot UAs.
  if (!page) return next();

  const [title, description] = page.map(escapeHtml);
  const ownImage = page[2];
  const canonical = escapeHtml(new URL(path, url.origin).href);
  const image = escapeHtml(new URL(ownImage || '/social/hero-halftone-og-v1.jpg', url.origin).href);
  const twitterImage = escapeHtml(new URL(ownImage || '/social/hero-halftone-x-v1.jpg', url.origin).href);
  const video = escapeHtml(new URL('/social/hero-halftone-og-v1.mp4', url.origin).href);
  const imageAlt = ownImage ? title : 'Harikrishnan, full-stack developer. hari.works';
  const videoTags = ownImage ? '' : `<meta property="og:video" content="${video}" />
<meta property="og:video:secure_url" content="${video}" />
<meta property="og:video:type" content="video/mp4" />
<meta property="og:video:width" content="1200" />
<meta property="og:video:height" content="630" />
`;
  const secureImage = url.protocol === 'https:' ? `<meta property="og:image:secure_url" content="${image}" />` : '';
  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="UTF-8" />
<title>${title}</title>
<meta name="description" content="${description}" />
<link rel="canonical" href="${canonical}" />
<meta property="og:title" content="${title}" />
<meta property="og:description" content="${description}" />
<meta property="og:image" content="${image}" />
${secureImage}
<meta property="og:image:type" content="image/jpeg" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta property="og:image:alt" content="${imageAlt}" />
${videoTags}<meta property="og:url" content="${canonical}" />
<meta property="og:type" content="${type}" />
<meta property="og:site_name" content="Harikrishnan V K | Portfolio" />
<meta property="og:locale" content="en_US" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:site" content="@harikrishnanvk" />
<meta name="twitter:creator" content="@harikrishnanvk" />
<meta name="twitter:title" content="${title}" />
<meta name="twitter:description" content="${description}" />
<meta name="twitter:image" content="${twitterImage}" />
<meta name="twitter:image:alt" content="${imageAlt}" />
</head><body><h1>${title}</h1><p>${description}</p><a href="${canonical}">Visit hari.works</a></body></html>`;

  return new Response(request.method === 'HEAD' ? null : html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=300', 'Vary': 'User-Agent', ...(unlisted.test(path) && noindex) },
  });
}
