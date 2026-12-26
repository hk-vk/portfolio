import { memo } from 'react';
import { Icon } from '../Icon';
import { APP_ICONS, SOURCES, authorOf, imageOf, isHandwritten, monthOf, seeded } from '../../lib/praise';

export const Badge = ({ source }) => {
  const { icon, color, ink } = SOURCES[source];
  return <span className="badge" style={{ '--b': color, '--i': ink }}><Icon icon={icon} className="ic" /></span>;
};

export const sizeOf = (text) => text.length < 26 ? 'huge' : text.length < 64 ? 'big' : text.length < 125 ? 'mid' : '';

export const Words = ({ note, markClass }) => {
  const at = note.highlight ? note.text.indexOf(note.highlight) : -1;
  if (at < 0) return note.text;
  return (
    <>
      {note.text.slice(0, at)}
      <mark className={markClass}>{note.highlight}</mark>
      {note.text.slice(at + note.highlight.length)}
    </>
  );
};

const edge = (note, paper) => {
  const random = seeded(note.id + 3);
  if (paper === 'clip') {
    const p = () => (random() * 5).toFixed(1) + 'px';
    const q = () => 'calc(100% - ' + p() + ')';
    return 'polygon(' + p() + ' ' + p() + ',' + q() + ' ' + p() + ',' + q() + ' ' + q() + ',' + p() + ' ' + q() + ')';
  }
  const steps = paper === 'receipt' ? 26 : 46;
  const points = [];
  for (let i = steps; i >= 0; i--) {
    const depth = paper === 'receipt' ? (i % 2 ? 7 : 0) : (random() * 7).toFixed(1);
    points.push((i / steps * 100).toFixed(1) + '% calc(100% - ' + depth + 'px)');
  }
  return 'polygon(0 0,100% 0,' + points.join(',') + ')';
};

const STAR_COLORS = ['#ff5d8f', '#7c5cff', '#ff7a2f'];
const Sticker = ({ note }) => {
  if (note.id % 4 === 2 && APP_ICONS[note.project]) return <img className="sticker" src={APP_ICONS[note.project]} alt="" />;
  if (note.id % 4 !== 1) return null;
  return (
    <svg className="sticker sparkle" viewBox="-2 -2 28 28" aria-hidden="true">
      <path d="M12 1L9 9L1 12L9 15L12 23L15 15L23 12L15 9L12 1Z" fill={STAR_COLORS[note.id % 3]} stroke="#fff" strokeWidth="3.4" strokeLinejoin="round" paintOrder="stroke" />
    </svg>
  );
};

const CoffeeRing = () => (
  <svg className="coffee" viewBox="0 0 120 120" fill="none" stroke="currentColor" aria-hidden="true">
    <circle cx="60" cy="60" r="50" strokeWidth="5" strokeDasharray="190 14 70 40" />
    <circle cx="61" cy="59" r="45.5" strokeWidth="1.4" strokeDasharray="120 30 90 10" />
  </svg>
);

export const paperOf = (note, sealed) => {
  if (sealed) return { paper: 'envelope', width: 300 };
  if (note.text === '') return { paper: 'photo', width: 286 };
  if (isHandwritten(note)) return { paper: 'note', width: 232 };
  return SOURCES[note.source];
};

export const Scrap = memo(({ note, sealed = false }) => {
  const { paper } = paperOf(note, sealed);
  const handwritten = paper === 'note';
  const cut = ['clip', 'torn', 'receipt'].includes(paper) ? { clipPath: edge(note, paper) } : undefined;
  const taped = paper === 'photo' || (paper === 'clip' && note.id % 2 === 1);

  return (
    <div className="lift">
      {taped && <div className={'tape t' + note.id % 4} style={{ '--t': (note.id % 3 * 3 - 4) + 'deg' }} />}
      {!sealed && <Sticker note={note} />}
      <div className={'paper k-' + paper + ' ' + note.color} style={cut}>
        {sealed ? (
          <>
            <svg className="flap" viewBox="0 0 300 176" preserveAspectRatio="none" fill="none" stroke="rgba(20,26,34,.28)" aria-hidden="true">
              <path d="M0 0 150 98 300 0" fill="rgba(255,255,255,.2)" />
            </svg>
            <div className="by"><Icon icon="tabler:lock" className="ic" /><div><b>{authorOf(note)}</b>Only you can see this</div></div>
          </>
        ) : (
          <>
            {imageOf(note) && <img className="shot" src={imageOf(note)} alt={note.text ? '' : 'Screenshot of the message'} />}
            {note.text && <p className={'msg ' + (handwritten ? (note.text.length < 30 ? 'loud' : '') : sizeOf(note.text))}><Words note={note} /></p>}
            {paper === 'receipt' && <CoffeeRing />}
            <div className="by">
              <Badge source={note.source} />
              <div><b>{authorOf(note)}</b>{note.project && note.project + ', '}<span>{monthOf(note.date)}</span></div>
            </div>
          </>
        )}
      </div>
    </div>
  );
});
