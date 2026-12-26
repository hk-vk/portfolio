import '@fontsource-variable/caveat';
import '../components/praise/praise.css';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import useSWR from 'swr';
import SEOHead from '../components/SEOHead';
import { Icon } from '../components/Icon';
import Folder from '../components/praise/Folder';
import Reader from '../components/praise/Reader';
import { Badge } from '../components/praise/Scrap';
import Wall from '../components/praise/Wall';
import { useClickSound } from '../components/praise/useClickSound';
import { useSmoothScroll } from '../context/SmoothScrollContext';
import { PROJECTS, SOURCES, fetchPraise } from '../lib/praise';

const EVERYTHING = { source: '', project: '', year: '' };
const NO_NOTES = [];

const Pick = ({ label, all, value, options, onChange }) => (
  <span className="pick">
    <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      <option value="">{all}</option>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
    <Icon icon="tabler:chevron-down" className="ic" />
  </span>
);

const nothingFound = ({ source, project, year }) =>
  ['Nothing', source && SOURCES[source].by, project && 'about ' + project, year && 'in ' + year, 'yet.'].filter(Boolean).join(' ');

const PraiseFile = () => {
  const { data, error, mutate } = useSWR('praise', fetchPraise, { revalidateOnFocus: false });
  const { lenis } = useSmoothScroll();
  const sound = useClickSound();
  const folder = useRef(null);
  const bag = useRef([]);
  const [filter, setFilter] = useState(EVERYTHING);
  const [reading, setReading] = useState(null);

  const owner = Boolean(data?.owner);
  const waiting = data?.notes.filter((note) => note.status === 'review').length ?? 0;
  const notes = useMemo(
    () => data ? data.notes.filter((note) => note.status !== 'review').sort((a, b) => b.date.localeCompare(a.date)) : NO_NOTES,
    [data],
  );
  const isShown = useCallback((note) =>
    (!filter.source || note.source === filter.source) &&
    (!filter.project || note.project === filter.project) &&
    (!filter.year || note.date.startsWith(filter.year)), [filter]);

  useEffect(() => {
    if (!reading) return undefined;
    lenis?.stop();
    return () => lenis?.start();
  }, [reading, lenis]);

  const read = (note, how) => setReading({ note, key: Date.now(), ...how });

  // Works through every note before repeating one.
  const draw = () => {
    if (!bag.current.length) {
      bag.current = [...notes].sort(() => Math.random() - 0.5);
      if (bag.current.length > 1 && bag.current.at(-1).id === reading?.note.id) bag.current.reverse();
    }
    return bag.current.pop();
  };

  const set = (key) => (value) => setFilter((current) => ({ ...current, [key]: value }));
  const has = (key, value) => notes.some((note) => note[key] === value);
  const years = [...new Set(notes.map((note) => note.date.slice(0, 4)))];

  return (
    <div className="praise">
      <SEOHead title="Praise file | Harikrishnan V K" description="Nice things people have said about the things I make." image="/social/praise-file-og-v1.jpg" url="/praise-file" robots="noindex, nofollow" />
      <Folder ref={folder} notes={notes} sound={sound} onRead={read} onSurprise={() => folder.current.pull(draw())} />

      <div className="bar">
        {notes.length > 0 && (
          <div className="sentence">
            From{' '}
            <span className={filter.source ? 'places some' : 'places'} role="group" aria-label="Where it was said">
              {Object.keys(SOURCES).filter((key) => has('source', key)).map((key) => (
                <button key={key} type="button" title={SOURCES[key].name} aria-label={SOURCES[key].name} aria-pressed={filter.source === key}
                  onClick={() => set('source')(filter.source === key ? '' : key)}>
                  <Badge source={key} />
                </button>
              ))}
            </span>{' '}
            about <Pick label="Project" all="everything" value={filter.project} options={PROJECTS.filter((project) => has('project', project))} onChange={set('project')} />{' '}
            in <Pick label="Year" all="any year" value={filter.year} options={years} onChange={set('year')} />
          </div>
        )}
        {owner && (
          <div className="owner">
            {waiting > 0 && <Link to="/praise-file/desk" className="btn quiet">Review {waiting} new</Link>}
            <Link to="/praise-file/desk?add" className="btn quiet">Add one</Link>
          </div>
        )}
      </div>

      {error && !data && (
        <div className="empty"><p>The folder would not open.</p><button type="button" className="btn quiet" onClick={() => mutate()}>Try again</button></div>
      )}
      {notes.length > 0 && !notes.some(isShown) && (
        <div className="empty"><p>{nothingFound(filter)}</p><button type="button" className="btn quiet" onClick={() => setFilter(EVERYTHING)}>Show everything</button></div>
      )}
      <Wall notes={notes} isShown={isShown} folder={folder} onRead={read} />
      <Reader reading={reading} owner={owner} sound={sound} onNext={() => read(draw(), { fold: true })} onClosed={() => setReading(null)} />
    </div>
  );
};

export default PraiseFile;
