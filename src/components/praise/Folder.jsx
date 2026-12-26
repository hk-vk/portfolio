import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../Icon';
import { Badge } from './Scrap';
import { EASE, authorOf, isCalm } from '../../lib/praise';

const SPOTS = [[27, 42, -6, 24], [38, 14, -2.5, 24], [51, 0, 1.5, 23], [63, 20, 4, 23], [75, 44, 7.5, 23]];
const SMALL_SPOTS = [[30, 30, -5, 38], [46, 4, 1.5, 36], [66, 26, 6, 34]];

// A ribbon of lines that starts narrow at the left and opens out to the right. Each line's sway trails
// the one above by less than the gap between them, so they never cross.
const LINES = 24;
const ribbonPath = (width, height) => {
  let path = '';
  for (let line = 0; line < LINES; line++) {
    for (let step = 0; step <= 80; step++) {
      const t = step / 80;
      const middle = height * (0.86 - 0.42 * t);
      const gap = height * (0.012 + 0.05 * t ** 1.6);
      const sway = Math.sin(t * 5.4 + line * 0.09) * height * 0.16 * t;
      path += (step ? 'L' : 'M') + (t * width).toFixed(1) + ' ' + (middle + (line - LINES / 2) * gap + sway).toFixed(1);
    }
  }
  return path;
};

const Folder = forwardRef(({ notes, sound, onRead, onSurprise }, ref) => {
  const root = useRef(null);
  const front = useRef(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const spots = size.width && size.width < 600 ? SMALL_SPOTS : SPOTS;

  useLayoutEffect(() => {
    const measure = () => setSize({ width: front.current.offsetWidth, height: front.current.offsetHeight });
    const observer = new ResizeObserver(measure);
    measure();
    observer.observe(front.current);
    return () => observer.disconnect();
  }, []);

  // The newest few, one per colour.
  const peeks = useMemo(() => {
    const colors = new Set();
    return notes.filter((note) => note.text && note.status !== 'private' && !colors.has(note.color) && colors.add(note.color)).slice(0, 5);
  }, [notes]);

  const pull = async (note, paper) => {
    const papers = [...root.current.querySelectorAll('.peek')];
    const element = paper || papers[Math.floor(Math.random() * papers.length)];
    const box = root.current.getBoundingClientRect();
    if (!element || isCalm() || box.bottom < 80 || box.top > window.innerHeight) return onRead(note, { fold: true });

    front.current.animate([{ transform: 'none' }, { transform: 'rotateX(-13deg)' }, { transform: 'none' }], { duration: 760, easing: 'ease-in-out' });
    const rest = getComputedStyle(element).transform;
    await element.animate([{ transform: rest }, { transform: 'translateY(-74px) rotate(0deg)' }], { duration: 230, easing: 'cubic-bezier(.3,0,.3,1)' }).finished;
    const { left, top, width, height } = element.getBoundingClientRect();
    element.animate([
      { opacity: 0, transform: 'translateY(-74px)' },
      { opacity: 0, transform: 'translateY(30px)', offset: 0.7 },
      { opacity: 1, transform: rest },
    ], { duration: 900, easing: EASE });
    onRead(note, { fold: true, from: () => ({ left, top: top - 74, width, height }) });
  };

  useImperativeHandle(ref, () => ({
    pull,
    box: () => root.current.getBoundingClientRect(),
    openUp: () => {
      front.current.animate([
        { transform: 'none' }, { transform: 'rotateX(-16deg)', offset: 0.3 }, { transform: 'rotateX(-16deg)', offset: 0.55 }, { transform: 'none' },
      ], { duration: 1300, easing: 'ease-in-out' });
    },
  }));

  return (
    <section className="folder" ref={root}>
      <div className="fback" />
      <div className="peeks">
        {peeks.slice(0, spots.length).map((note, index) => {
          const [x, y, r, w] = spots[index];
          return (
            <button key={note.id} type="button" className={'peek ' + note.color} aria-label={'Read the note from ' + authorOf(note)}
              style={{ '--x': x + '%', '--y': y + 'px', '--r': r + 'deg', '--w': w + '%', '--d': 60 + index * 50 + 'ms' }}
              onClick={(event) => pull(note, event.currentTarget)}>
              <Badge source={note.source} />{note.text}
            </button>
          );
        })}
      </div>
      <div className="ffront" ref={front}>
        <svg className="waves" viewBox={'0 0 ' + size.width + ' ' + size.height} aria-hidden="true"><path d={ribbonPath(size.width, size.height)} /></svg>
        <button type="button" className="mute" onClick={sound.toggle} aria-label={sound.on ? 'Turn sound off' : 'Turn sound on'}>
          <Icon icon={sound.on ? 'tabler:volume' : 'tabler:volume-off'} className="ic" />
        </button>
        <h1>Praise file</h1>
        <div className="silver sheen" aria-hidden="true" />
        <div className="frow">
          <p>Nice things people have said about the things I make. I open this on the slow days.</p>
          <button type="button" className="btn metal sheen" disabled={!notes.length} onClick={onSurprise} {...sound.press}>Surprise me</button>
        </div>
      </div>
    </section>
  );
});

export default Folder;
