// Each source has its own kind of paper on the wall.
export const SOURCES = {
  github: { name: 'GitHub', by: 'on GitHub', paper: 'torn', width: 340, host: 'github.com', icon: 'simple-icons:github', color: '#1f2328' },
  bmc: { name: 'Buy Me a Coffee', by: 'on Buy Me a Coffee', paper: 'receipt', width: 330, host: 'buymeacoffee.com', icon: 'simple-icons:buymeacoffee', color: '#ffdd00', ink: '#1c1f24' },
  x: { name: 'X', by: 'on X', paper: 'clip', width: 312, host: 'x.com', icon: 'simple-icons:x', color: '#000' },
  linkedin: { name: 'LinkedIn', by: 'on LinkedIn', paper: 'clip', width: 340, host: 'linkedin.com', icon: 'tabler:brand-linkedin', color: '#0a66c2' },
  producthunt: { name: 'Product Hunt', by: 'on Product Hunt', paper: 'clip', width: 300, host: 'producthunt.com', icon: 'simple-icons:producthunt', color: '#ff6154' },
  peerlist: { name: 'Peerlist', by: 'on Peerlist', paper: 'clip', width: 330, host: 'peerlist.io', icon: 'simple-icons:peerlist', color: '#00aa45' },
  reddit: { name: 'Reddit', by: 'on Reddit', paper: 'torn', width: 310, host: 'reddit.com', icon: 'simple-icons:reddit', color: '#ff4500' },
  hn: { name: 'Hacker News', by: 'on Hacker News', paper: 'index', width: 370, host: 'news.ycombinator.com', icon: 'simple-icons:ycombinator', color: '#ff6600' },
  email: { name: 'Email', by: 'by email', paper: 'letter', width: 384, icon: 'tabler:mail', color: '#3b59ee', personal: true },
  review: { name: 'App review', by: 'in an app review', paper: 'index', width: 290, icon: 'tabler:message-star', color: '#7c5cff' },
  feedback: { name: 'In-app feedback', by: 'in the app', paper: 'index', width: 310, icon: 'tabler:message-heart', color: '#ff5d8f', personal: true },
  message: { name: 'Personal message', by: 'in a message', paper: 'note', width: 250, icon: 'tabler:message-circle', color: '#18a957', personal: true },
};

export const PROJECTS = ['Unabridged', 'BadgeBar', 'txtskills', 'Git Talks', 'CodexPilot', 'ByTheTime', 'pi-connect', 'This website'];
export const COLORS = ['butter', 'coral', 'mint', 'sky', 'lilac', 'pink', 'tang', 'lime', 'cream'];
export const APP_ICONS = { Unabridged: '/praise/unabridged.png', BadgeBar: '/praise/badgebar.png', txtskills: '/praise/txtskills.svg' };

export const sourceFromUrl = (url) => {
  try {
    const host = new URL(url).hostname.replace(/^(www|old|m)\./, '');
    return Object.keys(SOURCES).find((key) => SOURCES[key].host === host);
  } catch {
    return undefined;
  }
};

export const authorOf = (note) => note.author && !note.hidden
  ? note.author
  : note.source === 'message' ? 'Someone I know' : `Someone ${SOURCES[note.source].by}`;

// Some dates only have a month ("2026-04").
const format = (date, options) => new Date(`${`${date}-01`.slice(0, 10)}T00:00`).toLocaleDateString('en', options);
export const monthOf = (date) => format(date, { month: 'short', year: 'numeric' });
export const dayOf = (date) => date.length < 8 ? monthOf(date) : format(date, { day: 'numeric', month: 'long', year: 'numeric' });

export const isHandwritten = (note) => Boolean(note.text) && (note.source === 'message' || note.text.length < 20);
export const imageOf = (note) => note.preview || (note.image && `/api/praise/images/${note.image}`);

// The same note always lands at the same angle with the same torn edge.
export const seeded = (seed) => {
  let value = seed * 9301 + 49297;
  return () => (value = (value * 9301 + 49297) % 233280) / 233280;
};

export const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const EASE = 'cubic-bezier(.22,1,.36,1)';

const request = async (path, method, body) => {
  const response = await fetch(`/api/praise${path}`, {
    method,
    headers: body && { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error || 'Could not reach the folder. Try again.');
  return data;
};

export const fetchPraise = () => request('', 'GET');
export const signIn = (password) => request('/session', 'POST', { password });
export const signOut = () => request('/session', 'DELETE');
export const addNote = (note) => request('/notes', 'POST', note);
export const updateNote = (note) => request(`/notes/${note.id}`, 'PUT', note);
export const removeNote = (id) => request(`/notes/${id}`, 'DELETE');
