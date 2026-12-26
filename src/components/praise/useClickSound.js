import { useEffect, useMemo, useRef, useState } from 'react';

// One quiet click, recorded by Josh Comeau (github.com/joshwcomeau/button-sounds, MIT).
// The file holds six takes, one per second: the press at 1.0s and its release at 1.2s.
const FILE = '/praise/click.mp3';
const TAKES = 6;
const STORAGE_KEY = 'praise-sound';

export const useClickSound = () => {
  const [on, setOn] = useState(() => localStorage.getItem(STORAGE_KEY) !== 'off');
  const player = useRef({ take: 0 });

  useEffect(() => {
    if (!on || player.current.file) return;
    player.current.file = fetch(FILE).then((response) => response.arrayBuffer()).catch(() => null);
  }, [on]);

  useEffect(() => () => { player.current.context?.close(); player.current = { take: 0 }; }, []);

  return useMemo(() => {
    const play = async (part) => {
      const sound = player.current;
      if (!on || !sound.file) return;
      // Browsers only allow audio after a click, so the context starts on the first one.
      sound.context ??= new AudioContext();
      sound.buffer ??= sound.file.then((data) => data && sound.context.decodeAudioData(data)).catch(() => null);
      const buffer = await sound.buffer;
      if (!buffer) return;
      if (part === 'down') sound.take = (sound.take + 1 + Math.floor(Math.random() * (TAKES - 1))) % TAKES;
      const source = sound.context.createBufferSource();
      const volume = sound.context.createGain();
      source.buffer = buffer;
      volume.gain.value = 0.18;
      source.connect(volume).connect(sound.context.destination);
      source.start(0, sound.take + (part === 'down' ? 1 : 1.2), part === 'down' ? 0.19 : 0.79);
    };
    const press = (release) => {
      play('down');
      window.addEventListener(release, () => play('up'), { once: true });
    };
    return {
      on,
      toggle: () => {
        localStorage.setItem(STORAGE_KEY, on ? 'off' : 'on');
        setOn(!on);
      },
      press: {
        onPointerDown: (event) => { if (!event.button) press('pointerup'); },
        onKeyDown: (event) => { if (!event.repeat && (event.key === 'Enter' || event.key === ' ')) press('keyup'); },
      },
    };
  }, [on]);
};
