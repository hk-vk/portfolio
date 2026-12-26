import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../Icon';
import { Badge, Words, sizeOf } from './Scrap';
import { EASE, authorOf, dayOf, imageOf, isCalm, isHandwritten } from '../../lib/praise';

const FOLD_EASE = 'cubic-bezier(.5,0,.2,1)';
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const drawMarker = (note) => note.querySelectorAll('mark').forEach((mark) => {
  mark.classList.remove('wait');
  if (isCalm()) return;
  mark.animate([{ backgroundSize: '0% 100%' }, { backgroundSize: '100% 100%' }], {
    duration: Math.min(900, 260 + mark.textContent.length * 13), easing: 'cubic-bezier(.4,0,.3,1)',
  });
});

const offsetTo = (origin, rect, height = rect.height) => ({
  x: origin.left + origin.width / 2 - rect.left - rect.width / 2,
  y: origin.top + origin.height / 2 - rect.top - height / 2,
  scale: Math.max(0.2, origin.width / rect.width),
});

// A folded copy of the note: the top half lies flat and the bottom half opens down over it.
const buildFold = (note, stage) => {
  const rect = note.getBoundingClientRect();
  const base = stage.getBoundingClientRect();
  const half = rect.height / 2;
  const copy = (top) => {
    const clone = note.cloneNode(true);
    clone.style.cssText = 'position:absolute;left:0;top:' + top + 'px;height:' + rect.height + 'px';
    clone.inert = true;
    return clone;
  };
  const div = (className, css, ...children) => {
    const element = document.createElement('div');
    element.className = className;
    element.style.cssText = css;
    element.append(...children);
    return element;
  };
  const back = div('rev ' + note.dataset.color, '', note.querySelector('.badge').cloneNode(true));
  const leaf = div('leaf', 'top:' + half + 'px;height:' + half + 'px;transform:rotateX(179.5deg)', div('', '', copy(-half)), back);
  const box = div('fold', 'left:' + (rect.left - base.left) + 'px;top:' + (rect.top - base.top) + 'px;width:' + rect.width + 'px;height:' + rect.height + 'px',
    div('half', 'top:0;height:' + half + 'px', copy(0)), leaf);
  box.setAttribute('aria-hidden', 'true');
  return { box, leaf, half };
};

const Reader = ({ reading, owner, sound, onNext, onClosed }) => {
  const dialog = useRef(null);
  const stage = useRef(null);
  const paper = useRef(null);
  const run = useRef(0);

  useLayoutEffect(() => {
    if (!reading) return undefined;
    const id = ++run.current;
    const stale = () => id !== run.current;
    const note = paper.current;
    const { from, fold } = reading;
    let folded = null;
    if (!dialog.current.open) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
    }
    requestAnimationFrame(() => dialog.current?.classList.add('on'));

    const enter = async () => {
      if (isCalm()) return note.animate([{ opacity: 0 }, { opacity: 1 }], 200);
      const rect = note.getBoundingClientRect();
      const origin = from ? from() : { left: window.innerWidth / 2 - 90, top: window.innerHeight + 40, width: 180, height: 120 };
      if (!fold) {
        const { x, y, scale } = offsetTo(origin, rect);
        await note.animate([
          { transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')', opacity: 0.2 }, { opacity: 1, offset: 0.35 }, { transform: 'none' },
        ], { duration: 480, easing: EASE }).finished;
        return undefined;
      }
      folded = buildFold(note, stage.current);
      const { box, leaf, half } = folded;
      const { x, y, scale } = offsetTo(origin, rect, half);
      const resting = 'translate(0,' + half / 2 + 'px) rotate(' + (Math.random() * 5 - 2.5).toFixed(1) + 'deg)';
      note.style.opacity = 0;
      stage.current.append(box);
      await box.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) scale(' + scale + ')' }, { transform: resting }], { duration: 560, easing: EASE, fill: 'forwards' }).finished;
      await wait(110);
      if (stale()) return undefined;
      box.animate([{ transform: resting }, { transform: 'none' }], { duration: 640, easing: FOLD_EASE, fill: 'forwards' });
      await leaf.animate([{ transform: 'rotateX(179.5deg)' }, { transform: 'rotateX(0deg)' }], { duration: 640, easing: FOLD_EASE, fill: 'forwards' }).finished;
      return undefined;
    };
    enter().then(() => {
      if (stale()) return;
      folded?.box.remove();
      note.style.opacity = '';
      drawMarker(note);
    });
    return () => {
      run.current += 1;
      folded?.box.remove();
      note.style.opacity = '';
    };
  }, [reading]);

  const leave = async (keyframe, options) => {
    const id = ++run.current;
    stage.current.querySelector('.fold')?.remove();
    paper.current.style.opacity = '';
    await paper.current.animate([{ transform: 'none', opacity: 1 }, { transform: isCalm() ? 'none' : keyframe, opacity: 0 }], { fill: 'forwards', ...options }).finished;
    return id === run.current;
  };

  const next = async () => {
    if (await leave('translate(50px,-50px) rotate(4deg)', { duration: 190, easing: 'ease-in' })) onNext();
  };

  const close = async () => {
    dialog.current.classList.remove('on');
    const origin = reading.from?.();
    const { x, y, scale } = origin ? offsetTo(origin, paper.current.getBoundingClientRect()) : { x: 0, y: 60, scale: 0.94 };
    if (await leave('translate(' + x + 'px,' + y + 'px) scale(' + scale + ')', { duration: isCalm() ? 120 : 260, easing: 'cubic-bezier(.4,0,.2,1)' })) dialog.current.close();
  };

  const note = reading?.note;
  const handwritten = note && isHandwritten(note);
  return (
    <dialog ref={dialog} aria-label="A kind word" data-lenis-prevent onCancel={(event) => { event.preventDefault(); close(); }} onClose={onClosed}>
      <div className="veil" />
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: Escape and the button below close it too */}
      <div className="stage" ref={stage} onClick={(event) => { if (event.target === stage.current) close(); }}>
        {note && (
          <div key={reading.key} ref={paper} data-color={note.color} className={'note ' + note.color + (handwritten ? ' hand' : '')}>
            {imageOf(note) && <img className="shot" src={imageOf(note)} alt={note.text ? '' : 'Screenshot of the message'} />}
            {note.text && <p className={'msg ' + (handwritten ? '' : sizeOf(note.text))}><Words note={note} markClass="wait" /></p>}
            <div className="by">
              <Badge source={note.source} />
              <div><b>{authorOf(note)}</b>{note.project && 'About ' + note.project + ', '}{dayOf(note.date)}</div>
              <div className="links">
                {owner && <Link to={'/praise-file/desk?edit=' + note.id}>Edit</Link>}
                {note.url && <a href={note.url} target="_blank" rel="noopener noreferrer">See the original <Icon icon="tabler:arrow-up-right" className="ic" /></a>}
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="acts">
        <button type="button" className="btn metal sheen" onClick={next} {...sound.press}>Surprise me</button>
        <button type="button" className="btn quiet" onClick={close}>Put it back</button>
      </div>
    </dialog>
  );
};

export default Reader;
