import '@fontsource-variable/caveat';
import '../components/praise/praise.css';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import useSWR from 'swr';
import SEOHead from '../components/SEOHead';
import { Icon } from '../components/Icon';
import { Scrap, paperOf } from '../components/praise/Scrap';
import { COLORS, PROJECTS, SOURCES, addNote, fetchPraise, removeNote, signIn, signOut, sourceFromUrl, updateNote } from '../lib/praise';

const today = () => new Date().toLocaleDateString('en-CA');

// The colour used longest ago, so neighbours on the wall differ.
const nextColor = (notes) => {
  const recent = notes.map((note) => note.color);
  return COLORS.reduce((best, color) => recent.lastIndexOf(color) < recent.lastIndexOf(best) ? color : best);
};

const blankNote = (notes) => ({
  id: Math.max(0, ...notes.map((note) => note.id)) + 1,
  source: 'github', author: '', date: today(), project: '', text: '', highlight: '', url: '',
  color: nextColor(notes), hidden: false, image: '', status: 'public',
});

const shrinkImage = async (file) => {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1200 / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.86);
};

const SignIn = ({ onDone }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    try {
      await signIn(password);
      onDone();
    } catch (problem) {
      setError(problem.message);
    }
  };
  return (
    <form className="signin" onSubmit={submit}>
      <h1>Open the desk</h1>
      <label className="field wide">Password
        <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} />
      </label>
      {error && <p className="problem" role="alert">{error}</p>}
      <button type="submit" className="btn solid">Sign in</button>
    </form>
  );
};

const Preview = ({ note, onHighlight }) => {
  const shown = note.text || note.preview || note.image ? note : { ...note, text: 'Their words will show up here.' };
  const pickWords = () => setTimeout(() => {
    const words = window.getSelection().toString().trim();
    if (!words || !note.text.includes(words)) return;
    onHighlight(words);
    window.getSelection().removeAllRanges();
  });
  return (
    <div className="preview">
      <article className="scrap" style={{ width: 'min(' + paperOf(shown).width + 'px,100%)' }} onPointerUp={pickWords}><Scrap note={shown} /></article>
      {note.text && <p className="tip">{note.highlight ? 'Select different words to move the highlight.' : 'Select the words that got you to highlight them.'}</p>}
      {note.url && <a className="tip" href={note.url} target="_blank" rel="noopener noreferrer">See the original</a>}
    </div>
  );
};

const Editor = ({ start, mode, notes, onSaved }) => {
  const [note, setNote] = useState(start);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (fields) => { setError(''); setNote((current) => ({ ...current, ...fields })); };
  const field = (name) => ({ name, value: note[name], onChange: (event) => change({ [name]: event.target.value }) });
  const changeSource = (source) => ({ source, status: SOURCES[source].personal ? 'private' : 'public' });

  const isPrivate = note.status === 'private';
  const { personal } = SOURCES[note.source];
  const twin = mode === 'add' && note.url && note.source !== 'bmc' && notes.find((item) => item.url === note.url);

  const run = async (work, message) => {
    setBusy(true);
    try {
      await work();
      await onSaved(message);
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };
  const save = (event) => {
    event.preventDefault();
    const { preview, ...fields } = note;
    run(() => mode === 'add' ? addNote({ ...fields, image: preview }) : updateNote(fields), isPrivate ? 'Kept private' : mode === 'edit' ? 'Saved' : 'Published');
  };
  const discard = () => {
    if (mode === 'edit' && !window.confirm('Throw this note away? You can’t get it back.')) return;
    run(() => removeNote(note.id), 'Thrown away');
  };
  const addImage = async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    try {
      change({ preview: await shrinkImage(file) });
    } catch {
      setError('That picture would not open. Try a JPEG or PNG.');
    }
  };

  return (
    <div className="split">
      <Preview note={note} onHighlight={(highlight) => change({ highlight })} />
      <form className="editor" onSubmit={save} noValidate>
        {mode !== 'review' && (
          <>
            <label className="field wide">Link to the original
              <input type="url" placeholder="Paste a link, or leave empty" autoComplete="off" {...field('url')} onChange={({ target }) => {
                const source = sourceFromUrl(target.value);
                change({ url: target.value, ...(mode === 'add' && source && changeSource(source)) });
              }} />
            </label>
            {twin && <p className="notice">This one is already in the folder. <Link to={'/praise-file/desk?edit=' + twin.id}>Edit it</Link></p>}
            <label className="field wide">What they said
              <textarea {...field('text')} onChange={({ target }) => change({ text: target.value, ...(!target.value.includes(note.highlight) && { highlight: '' }) })} />
            </label>
          </>
        )}
        <label className="field">From<input autoComplete="off" {...field('author')} /></label>
        <label className="field">Date<input type={note.date.length === 7 ? 'month' : 'date'} {...field('date')} /></label>
        <label className="field">Where
          <select {...field('source')} onChange={({ target }) => change(changeSource(target.value))}>
            {Object.entries(SOURCES).map(([key, { name }]) => <option key={key} value={key}>{name}</option>)}
          </select>
        </label>
        <label className="field">About
          <select {...field('project')}>
            <option value="">Nothing specific</option>
            {PROJECTS.map((project) => <option key={project}>{project}</option>)}
          </select>
        </label>
        {mode === 'add' && (
          <label className="photo wide"><Icon icon="tabler:photo-plus" className="ic" />{note.preview ? 'Change the screenshot' : 'Add a screenshot'}
            <input className="sr-only" type="file" accept="image/*" onChange={addImage} />
          </label>
        )}
        <label className="check wide"><input type="checkbox" checked={note.hidden} onChange={(event) => change({ hidden: event.target.checked })} />Hide their name and link on the page</label>
        <fieldset className="wide">
          <legend>Who can read it</legend>
          <div className="choices">
            <label><input type="radio" name="status" checked={!isPrivate} onChange={() => change({ status: 'public' })} />Everyone</label>
            <label><input type="radio" name="status" checked={isPrivate} onChange={() => change({ status: 'private' })} />Only me</label>
          </div>
          {personal && <small>{isPrivate ? 'Emails, messages and app feedback start private. Ask them before you share it.' : 'Make sure they are happy for this to be public.'}</small>}
        </fieldset>
        {error && <p className="problem wide" role="alert">{error}</p>}
        <div className="actions wide">
          <button type="submit" className="btn solid" disabled={busy || Boolean(twin)}>{isPrivate ? 'Keep private' : mode === 'edit' ? 'Save' : 'Publish'}</button>
          {mode !== 'add' && <button type="button" className="btn quiet" disabled={busy} onClick={discard}>Throw away</button>}
        </div>
      </form>
    </div>
  );
};

const PraiseDesk = () => {
  const { data, error, mutate } = useSWR('praise', fetchPraise, { revalidateOnFocus: false });
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState('');
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const notes = data?.notes ?? [];
  const waiting = notes.filter((note) => note.status === 'review');
  const editId = Number(params.get('edit'));
  const mode = editId ? 'edit' : params.has('add') ? 'add' : 'review';
  const blank = useMemo(() => data && blankNote(data.notes), [data]);
  const start = mode === 'edit' ? notes.find((note) => note.id === editId) : mode === 'add' ? blank : waiting[0] && { ...waiting[0], status: 'public' };

  const saved = async (text) => {
    setMessage(text);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(''), 2200);
    await mutate();
    if (mode !== 'review') navigate('/praise-file');
  };

  let content = null;
  if (error && !data) content = <div className="empty"><p>The desk would not open.</p><button type="button" className="btn quiet" onClick={() => mutate()}>Try again</button></div>;
  else if (data && !data.owner) content = <SignIn onDone={() => mutate()} />;
  else if (data) {
    content = (
      <>
        <header>
          <nav className="tabs" aria-label="Desk">
            <Link to="/praise-file/desk" aria-current={mode === 'review' ? 'page' : undefined}>Review{waiting.length > 0 && ' ' + waiting.length}</Link>
            <Link to="/praise-file/desk?add" aria-current={mode === 'add' ? 'page' : undefined}>Add one</Link>
          </nav>
          <Link to="/praise-file" className="btn plain back"><Icon icon="tabler:arrow-left" className="ic" />Back to the folder</Link>
          <button type="button" className="btn plain" onClick={() => signOut().then(() => mutate())}>Sign out</button>
        </header>
        {start
          ? <Editor key={mode + start.id} start={start} mode={mode} notes={notes} onSaved={saved} />
          : <div className="empty"><p>{mode === 'edit' ? 'That note is gone.' : 'Nothing left to review.'}</p><Link to="/praise-file/desk?add" className="btn quiet">Add one yourself</Link></div>}
      </>
    );
  }

  return (
    <div className="praise desk">
      <SEOHead title="Desk | Praise file" description="Add and review notes." url="/praise-file/desk" robots="noindex, nofollow" />
      {content}
      <div className={message ? 'toast on' : 'toast'} role="status">{message}</div>
    </div>
  );
};

export default PraiseDesk;
