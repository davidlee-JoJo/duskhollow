import { useEffect, useState, type CSSProperties } from 'react';
import { initNativeShell } from './native';
import { getGameBridge } from '../game/bridge';
import { sfx } from '../game/audio/Sfx';
import { audioDirector } from '../game/audio/AudioDirector';
import { musicSceneFor } from '../game/audio/musicScenes';
import { titleVoiceFile, voiceOver } from '../game/audio/voice';
import { ensureGameStarted } from '../game/lazyGame';
import { BuildDialog } from '../ui/BuildDialog';
import { ChapterClearDialog } from '../ui/ChapterClearDialog';
import { EndingDialog } from '../ui/EndingDialog';
import { CharacterSelectDialog } from '../ui/CharacterSelectDialog';
import { DeathDialog } from '../ui/DeathDialog';
import { HubView } from '../ui/HubView';
import { Hud } from '../ui/Hud';
import { InventoryDialog } from '../ui/InventoryDialog';
import { PauseDialog } from '../ui/PauseDialog';
import { RiftChoiceDialog } from '../ui/RiftChoiceDialog';
import { RiftClearDialog } from '../ui/RiftClearDialog';
import { StartDialog } from '../ui/StartDialog';
import { TitleScreen } from '../ui/TitleScreen';
import { TouchControls } from '../ui/TouchControls';
import {
  autosaveNow,
  getUiState,
  resetUiForNewRun,
  setBuildOpen,
  setInventoryOpen,
  setPauseOpen,
  setZoneAction,
  useUi,
} from './store';

const EMBER_FIELD = Array.from({ length: 18 }, (_, i) => {
  const drift = (i % 2 === 0 ? 1 : -1) * (18 + ((i * 7) % 52));
  return {
    left: `${(i * 37 + 11) % 100}%`,
    delay: `${-((i * 1.9) % 17)}s`,
    duration: `${11 + ((i * 5) % 9)}s`,
    drift: `${drift}px`,
    size: `${1.6 + (i % 4) * 0.8}px`,
    opacity: 0.35 + ((i * 13) % 42) / 100,
  };
});

function AmbientEmbers() {
  return (
    <div className="ambient-embers" aria-hidden="true">
      {EMBER_FIELD.map((e, i) => (
        <span
          key={i}
          className="ember"
          style={
            {
              left: e.left,
              width: e.size,
              height: e.size,
              opacity: e.opacity,
              animationDelay: e.delay,
              animationDuration: e.duration,
              '--drift': e.drift,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function App() {
  const phase = useUi((s) => s.phase);
  const pauseOpen = useUi((s) => s.pauseOpen);
  const buildOpen = useUi((s) => s.buildOpen);
  const inventoryOpen = useUi((s) => s.inventoryOpen);
  const dead = useUi((s) => s.dead);
  const hurtTick = useUi((s) => s.hurtTick);
  const locale = useUi((s) => s.settings.locale);
  const sound = useUi((s) => s.settings.sound);
  const touchControls = useUi((s) => s.settings.touchControls);
  const masterVolume = useUi((s) => s.settings.masterVolume);
  const sfxVolume = useUi((s) => s.settings.sfxVolume);
  const musicVolume = useUi((s) => s.settings.musicVolume);
  const ambientVolume = useUi((s) => s.settings.ambientVolume);
  const voiceVolume = useUi((s) => s.settings.voiceVolume);
  const wave = useUi((s) => s.hud.wave);
  const kills = useUi((s) => s.hud.kills);
  const bestWave = useUi((s) => s.hud.bestWave);
  const bossPhase = useUi((s) => s.hud.boss?.phase ?? null);
  const chapterClearOpen = useUi((s) => s.chapterClear !== null);
  const endingOpen = useUi((s) => s.endingOpen);
  const riftClearOpen = useUi((s) => s.riftClear !== null);
  const riftChoiceOpen = useUi((s) => s.riftChoice !== null || s.riftChoiceDecision !== null);
  const zoneId = useUi((s) => s.zoneId);
  // Character select / create overlay: opened from the title screen or the pause menu.
  const [charSelectOpen, setCharSelectOpen] = useState(false);
  // D-13: the opening title screen comes first; the start menu opens only after entering.
  const [titleEntered, setTitleEntered] = useState(false);
  // D-15: TTS prologue narration playback state on the title screen.
  const [voicePlaying, setVoicePlaying] = useState(false);

  // D-27: native Android shell (landscape lock, immersive bars, back button, background pause).
  useEffect(() => {
    void initNativeShell();
  }, []);

  // Unlock WebAudio (SFX + music director) on the first user gesture (browser autoplay policy).
  useEffect(() => {
    const unlock = () => {
      sfx.unlock();
      audioDirector.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // D-6: audio mixer — master / sfx / music volume tracks with the legacy `sound` mute switch.
  useEffect(() => {
    sfx.setEnabled(sound);
    audioDirector.setEnabled(sound);
    voiceOver.setEnabled(sound);
  }, [sound]);

  useEffect(() => {
    sfx.setVolumes({ master: masterVolume, sfx: sfxVolume, music: musicVolume });
    audioDirector.setVolumes({ master: masterVolume, music: musicVolume, ambient: ambientVolume });
    // D-26: voice follows master × voice volume (master is 0–100, voice 0–100).
    voiceOver.setVolume(masterVolume * (voiceVolume / 100));
  }, [masterVolume, sfxVolume, musicVolume, ambientVolume, voiceVolume]);

  // D-26: duck music / ambience while a voice-over line is playing.
  useEffect(() => {
    voiceOver.setActiveListener((active) => audioDirector.setVoiceDucking(active));
    return () => voiceOver.setActiveListener(null);
  }, []);

  // D-15: stop any narration when the app unmounts.
  useEffect(() => () => voiceOver.stop(), []);

  // D-6: music / ambience routing by phase, zone, boss phase and settlement dialog.
  useEffect(() => {
    audioDirector.setScene(
      musicSceneFor({
        phase,
        zoneId,
        bossPhase,
        victoryOpen: chapterClearOpen || endingOpen || riftClearOpen,
        endingOpen,
      }),
    );
  }, [phase, zoneId, bossPhase, chapterClearOpen, endingOpen, riftClearOpen]);

  // Flush pending autosave work when the tab is hidden or closed; D-12 pauses music while hidden.
  useEffect(() => {
    const flush = () => {
      void autosaveNow();
    };
    const onVisibility = () => {
      const hidden = document.visibilityState === 'hidden';
      audioDirector.setPageHidden(hidden);
      if (hidden) flush();
    };
    audioDirector.setPageHidden(document.visibilityState === 'hidden');
    window.addEventListener('beforeunload', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('beforeunload', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  useEffect(() => {
    document.title =
      locale === 'en'
        ? 'DUSKHOLLOW: Oath of the Last Ember · Three Oaths & Cinderhold (P2D)'
        : '暮淵：餘燼之誓 · 灰燼堡與三職業試煉（P2D）';
  }, [locale]);

  // Global shortcuts while playing: Esc opens pause, K opens the build panel,
  // I opens the inventory drawer. When any dialog is already open, that dialog
  // handles its own keys.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const s = getUiState();
      if (event.key === 'Escape') {
        if (s.phase !== 'playing' || s.dead || s.pauseOpen || s.buildOpen) return;
        if (document.querySelector('dialog[open]')) return;
        event.preventDefault();
        setPauseOpen(true);
        return;
      }
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      const isBuild = event.code === 'KeyK' || event.key === 'k' || event.key === 'K';
      const isInventory = event.code === 'KeyI' || event.key === 'i' || event.key === 'I';
      if (!isBuild && !isInventory) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
      ) {
        return;
      }
      if (s.phase !== 'playing' || s.dead || s.pauseOpen || s.buildOpen || s.inventoryOpen) return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      sfx.unlock();
      if (isBuild) setBuildOpen(true);
      else setInventoryOpen(true);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Once a dialog/drawer closes and gameplay resumes, drop focus from the
  // invisible invoker so Space / Enter go to the game instead of a button.
  useEffect(() => {
    if (phase !== 'playing' || pauseOpen || buildOpen || inventoryOpen || dead || charSelectOpen) return;
    const raf = window.requestAnimationFrame(() => {
      const el = document.activeElement;
      if (el instanceof HTMLElement && el !== document.body) el.blur();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [phase, pauseOpen, buildOpen, inventoryOpen, dead, charSelectOpen]);

  // Defensive: pause state and death should never overlap (e.g. paused while dead).
  useEffect(() => {
    if (dead && pauseOpen) setPauseOpen(false);
  }, [dead, pauseOpen]);

  const handleTitleEnter = () => {
    voiceOver.stop();
    setVoicePlaying(false);
    sfx.unlock();
    audioDirector.unlock();
    sfx.play('portal');
    setTitleEntered(true);
    // D-19 (F1): start loading the Phaser runtime while the start menu is open.
    void ensureGameStarted();
  };

  const handleToggleTitleVoice = () => {
    sfx.unlock();
    audioDirector.unlock();
    if (voicePlaying || voiceOver.isPlaying()) {
      voiceOver.stop();
      setVoicePlaying(false);
      return;
    }
    voiceOver.setEnabled(sound);
    voiceOver.setVolume(masterVolume);
    voiceOver.play(titleVoiceFile(locale), (playing) => setVoicePlaying(playing));
  };

  const handleBackToTitle = () => {
    setTitleEntered(false);
  };

  const handleEnter = () => {
    sfx.unlock();
    audioDirector.unlock();
    sfx.play('uiClick');
    setCharSelectOpen(true);
  };

  /** Called after a character was created or a slot was loaded: restart the run with the new state. */
  const handleEnterGame = () => {
    // D-19 (F1): the Phaser runtime is lazily imported; wait until its scene bridge exists.
    void ensureGameStarted().then((ready) => {
      if (!ready) return;
      resetUiForNewRun();
      getGameBridge()?.restartRun();
      setCharSelectOpen(false);
    });
  };

  const handleSwitchCharacter = () => {
    setPauseOpen(false);
    setCharSelectOpen(true);
  };

  const handleReturnHub = () => {
    setPauseOpen(false);
    sfx.play('portal');
    setZoneAction('hub');
  };

  const handleOpenPause = () => {
    sfx.unlock();
    setPauseOpen(true);
  };

  const handleOpenBuild = () => {
    sfx.unlock();
    setBuildOpen(true);
  };

  const handleCloseBuild = () => {
    setBuildOpen(false);
  };

  const handleOpenInventory = () => {
    sfx.unlock();
    setInventoryOpen(true);
  };

  const handleCloseInventory = () => {
    setInventoryOpen(false);
  };

  const handleResume = () => {
    setPauseOpen(false);
  };

  const handleRestart = () => {
    sfx.unlock();
    void ensureGameStarted().then((ready) => {
      if (!ready) return;
      resetUiForNewRun();
      getGameBridge()?.restartRun();
    });
  };

  const showPause = pauseOpen && phase === 'playing' && !dead;
  const showBuild = buildOpen && phase === 'playing' && !dead && !pauseOpen;
  const showInventory = inventoryOpen && phase === 'playing' && !dead && !pauseOpen && !buildOpen;
  const showDeath = dead && phase === 'playing';
  const showTouchControls =
    touchControls &&
    phase === 'playing' &&
    zoneId !== 'hub' &&
    !pauseOpen &&
    !buildOpen &&
    !inventoryOpen &&
    !dead &&
    !chapterClearOpen &&
    !endingOpen &&
    !riftClearOpen &&
    !riftChoiceOpen;

  return (
    <div className="app-shell" data-locale={locale}>
      <div className="screen-vignette" aria-hidden="true" />
      <AmbientEmbers />
      {hurtTick > 0 ? <div key={hurtTick} className="hurt-vignette" aria-hidden="true" /> : null}

      {phase === 'playing' && zoneId === 'hub' ? (
        <HubView
          onPause={handleOpenPause}
          onOpenBuild={handleOpenBuild}
          onOpenInventory={handleOpenInventory}
        />
      ) : null}
      {phase === 'playing' && zoneId !== 'hub' ? (
        <Hud onPause={handleOpenPause} onOpenBuild={handleOpenBuild} onOpenInventory={handleOpenInventory} />
      ) : null}
      {showTouchControls ? <TouchControls /> : null}

      <TitleScreen
        open={phase === 'intro' && !titleEntered}
        onEnter={handleTitleEnter}
        voicePlaying={voicePlaying}
        onToggleVoice={handleToggleTitleVoice}
      />
      <StartDialog
        open={phase === 'intro' && titleEntered && !charSelectOpen}
        onEnter={handleEnter}
        onBack={handleBackToTitle}
      />
      <CharacterSelectDialog
        open={charSelectOpen}
        onClose={() => setCharSelectOpen(false)}
        onEnterGame={handleEnterGame}
      />
      <InventoryDialog open={showInventory} onClose={handleCloseInventory} />
      <BuildDialog open={showBuild} onClose={handleCloseBuild} />
      <PauseDialog
        open={showPause}
        onResume={handleResume}
        onRestart={handleRestart}
        onSwitchCharacter={handleSwitchCharacter}
        onReturnHub={zoneId !== 'hub' ? handleReturnHub : undefined}
      />
      <DeathDialog
        open={showDeath}
        wave={wave}
        kills={kills}
        bestWave={bestWave}
        onRise={handleRestart}
      />
      <ChapterClearDialog />
      <EndingDialog />
      <RiftClearDialog />
      <RiftChoiceDialog />
    </div>
  );
}
