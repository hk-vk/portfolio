import { useEffect, useLayoutEffect, useRef } from 'react';
import { Scrap, paperOf } from './Scrap';
import { EASE, authorOf, isCalm, seeded } from '../../lib/praise';

const UNIT = 10;
const GAP = 26;

const place = (element, { x, y, r }) => {
  element.style.transform = 'translate(' + x + 'px,' + y + 'px) rotate(' + r + 'deg)';
};

// Drops each scrap into the lowest gap it fits, like papers pushed together on a table.
const arrange = (wall, elements) => {
  const width = wall.clientWidth;
  const small = width < 620;
  const columns = Math.floor((width + GAP) / UNIT);
  const heights = Array(columns).fill(0);
  const spots = elements.map((element, index) => {
    const span = Math.min(columns, Math.ceil((element.offsetWidth + GAP) / UNIT));
    let best = null;
    for (let column = 0; column + span <= columns; column++) {
      const under = heights.slice(column, column + span);
      const y = Math.max(...under);
      const score = y + under.reduce((sum, height) => sum + y - height, 0) / UNIT * 0.5;
      if (!best || score < best.score - 0.5) best = { column, y, score };
    }
    if (small && index % 2) best = { column: columns - span, y: Math.max(...heights.slice(columns - span)) };
    heights.fill(best.y + element.offsetHeight + GAP + 6, best.column, best.column + span);
    const random = seeded(Number(element.dataset.id) * 7 + 1);
    random();
    return {
      element,
      x: best.column * UNIT,
      y: best.y + (small ? 0 : random() * 8),
      r: (random() - 0.5) * (small ? 2.2 : 4.4),
      right: best.column * UNIT + element.offsetWidth,
    };
  });
  const offset = small ? 0 : Math.max(0, (width - Math.max(0, ...spots.map((spot) => spot.right))) / 2);
  wall.style.height = Math.max(...heights, 0) + 'px';
  return new Map(spots.map(({ element, x, y, r }) => [element, { x: x + offset, y, r }]));
};

const Wall = ({ notes, isShown, folder, onRead }) => {
  const wall = useRef(null);
  const positions = useRef(new Map());
  const spilled = useRef(false);
  const top = useRef(1);
  const dragged = useRef(false);

  useLayoutEffect(() => {
    const scraps = () => [...wall.current.querySelectorAll('.scrap:not(.gone)')];
    let sizes = '';
    const layout = () => {
      const elements = scraps();
      const next = [wall.current.clientWidth, ...elements.map((element) => element.offsetHeight)].join();
      if (next === sizes) return;
      sizes = next;
      positions.current = arrange(wall.current, elements);
      positions.current.forEach((position, element) => place(element, position));
    };
    layout();
    const observer = new ResizeObserver(layout);
    observer.observe(wall.current);
    scraps().forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [notes, isShown]);

  // Once per visit, the folder spills onto the wall.
  useEffect(() => {
    if (spilled.current || !notes.length) return;
    spilled.current = true;
    if (isCalm()) return;
    const from = folder.current.box();
    const to = wall.current.getBoundingClientRect();
    let order = 0;
    positions.current.forEach(({ x, y, r }, element) => {
      if (to.top + y > window.innerHeight + 500) return;
      const startX = from.left - to.left + from.width / 2 - element.offsetWidth / 2;
      const startY = from.top - to.top + 150 - element.offsetHeight / 2;
      element.animate([
        { transform: 'translate(' + startX + 'px,' + startY + 'px) rotate(' + (order % 2 ? 9 : -9) + 'deg) scale(.35)', opacity: 0 },
        { opacity: 1, offset: 0.3 },
        { transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + r + 'deg)' },
      ], { duration: 950, delay: 200 + order * 55, easing: EASE, fill: 'backwards' });
      order += 1;
    });
    folder.current.openUp();
  }, [notes, folder]);

  const grab = (event) => {
    dragged.current = false;
    if (event.pointerType !== 'mouse' || event.button) return;
    const element = event.currentTarget;
    const position = positions.current.get(element);
    const start = { ...position, left: event.clientX, top: event.clientY };
    let speed = 0;
    let last = event.clientX;

    const move = ({ clientX, clientY }) => {
      const dx = clientX - start.left;
      const dy = clientY - start.top;
      if (!dragged.current) {
        if (Math.hypot(dx, dy) < 5) return;
        dragged.current = true;
        element.classList.add('drag');
        element.style.zIndex = top.current += 1;
      }
      speed = speed * 0.8 + (clientX - last) * 0.2;
      last = clientX;
      Object.assign(position, { x: start.x + dx, y: start.y + dy, r: start.r + Math.max(-7, Math.min(7, speed * 0.7)) });
      place(element, position);
    };
    const drop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', drop);
      window.removeEventListener('pointercancel', drop);
      element.classList.remove('drag');
      if (!dragged.current) return;
      Object.assign(position, { x: position.x + speed * 3, r: start.r });
      place(element, position);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
  };

  return (
    <div className="wall" ref={wall}>
      {notes.map((note) => {
        const sealed = note.status === 'private';
        const shown = isShown(note);
        return (
          <article key={note.id} data-id={note.id} className={shown ? 'scrap' : 'scrap gone'} aria-hidden={!shown}
            style={{ width: 'min(' + paperOf(note, sealed).width + 'px,100%)' }} onPointerDown={grab} onDragStart={(event) => event.preventDefault()}>
            <Scrap note={note} sealed={sealed} />
            <button type="button" className="open" tabIndex={shown ? 0 : -1} aria-label={(sealed ? 'Open the private note from ' : 'Read the note from ') + authorOf(note)}
              onClick={(event) => {
                if (dragged.current) return;
                const element = event.currentTarget.parentElement;
                onRead(note, { fold: sealed, from: () => element.getBoundingClientRect() });
              }} />
          </article>
        );
      })}
    </div>
  );
};

export default Wall;
