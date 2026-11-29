import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, Pause, Play, RotateCcw } from "lucide-react";
import captions from "./video-captions.json";

const LENGTH = 300;
const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 1.75, 2];
const stamp = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export function ResearchVideo() {
  const player = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(LENGTH);
  const [playing, setPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [ready, setReady] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [error, setError] = useState("");
  const cue = time === 0 ? captions[0] : captions.find((item) => item.start <= time && time < item.end);
  const ended = time >= duration;
  const playLabel = ended ? "Replay video" : playing ? "Pause video" : "Play video";

  function syncMetadata() {
    const media = video.current;
    if (media && Number.isFinite(media.duration) && media.duration > 0) {
      setDuration(media.duration);
      setReady(true);
    }
  }

  useEffect(syncMetadata, []);

  useEffect(() => {
    if (!expanded) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setExpanded(false); };
    const fullscreen = () => { if (!document.fullscreenElement) setExpanded(false); };
    document.addEventListener("keydown", escape);
    document.addEventListener("fullscreenchange", fullscreen);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", escape);
      document.removeEventListener("fullscreenchange", fullscreen);
    };
  }, [expanded]);

  async function togglePlay() {
    const media = video.current;
    if (!media) return;
    if (!media.paused) { media.pause(); return; }
    if (media.ended) media.currentTime = 0;
    try { await media.play(); setError(""); }
    catch { setError("Playback could not start. Please try again."); }
  }

  async function toggleExpanded() {
    if (expanded) {
      if (document.fullscreenElement) await document.exitFullscreen();
      setExpanded(false);
      return;
    }
    setExpanded(true);
    // Expand the whole player so captions and controls stay outside the picture.
    try { await player.current?.requestFullscreen?.(); } catch { /* Inline expansion also works on mobile Safari. */ }
  }

  return (
    <section className="project-video-section" id="video" aria-labelledby="video-heading">
      <div className="project-video-heading">
        <h2 id="video-heading">Video overview</h2>
        <p id="video-description">5 minutes · English captions · No audio</p>
      </div>
      <div ref={player} className={`research-player${expanded ? " is-expanded" : ""}`} role="group" aria-label="PEC-Fuse video player">
        <video
          ref={video}
          className="project-video"
          playsInline
          preload="metadata"
          poster="./pec-fuse-overview-poster.png"
          width="1920"
          height="1080"
          aria-label="PEC-Fuse research overview"
          aria-describedby="video-description"
          onClick={togglePlay}
          onPlay={() => { setPlaying(true); syncMetadata(); }}
          onPause={() => setPlaying(false)}
          onEnded={() => { setPlaying(false); setTime(duration); }}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onRateChange={(event) => setPlaybackRate(event.currentTarget.playbackRate)}
          onLoadedMetadata={syncMetadata}
          onDurationChange={syncMetadata}
          onCanPlay={syncMetadata}
          onError={() => setError("The video could not be loaded. Please reload the page.")}
        >
          <source src="./pec-fuse-overview-web.mp4" type="video/mp4" />
        </video>
        <div className="research-captions" aria-label="English captions">
          <p>{cue?.text || "\u00a0"}</p>
        </div>
        <div className="research-video-controls" role="group" aria-label="Playback controls">
          <button className="research-video-play" type="button" onClick={togglePlay} aria-label={playLabel} title={playLabel}>
            {ended ? <RotateCcw /> : playing ? <Pause /> : <Play />}
          </button>
          <input
            type="range"
            min="0"
            max={duration}
            step="0.1"
            value={time}
            disabled={!ready}
            aria-label="Video progress"
            aria-valuetext={`${stamp(time)} of ${stamp(duration)}`}
            onChange={(event) => {
              const next = Number(event.currentTarget.value);
              if (video.current) video.current.currentTime = next;
              setTime(next);
            }}
          />
          <span className="research-video-time" aria-hidden="true">{stamp(time)} / {stamp(duration)}</span>
          <select
            className="research-video-speed"
            aria-label="Playback speed"
            title="Playback speed"
            value={playbackRate}
            onChange={(event) => {
              const rate = Number(event.currentTarget.value);
              if (video.current) video.current.playbackRate = rate;
              setPlaybackRate(rate);
            }}
          >
            {PLAYBACK_RATES.map((rate) => <option key={rate} value={rate}>{rate}×</option>)}
          </select>
          <button className="research-video-expand" type="button" onClick={toggleExpanded} aria-label={expanded ? "Exit full screen" : "Full screen"} title={expanded ? "Exit full screen" : "Full screen"}>
            {expanded ? <Minimize /> : <Maximize />}
          </button>
        </div>
        {error && <p className="research-video-error" role="alert">{error}</p>}
      </div>
    </section>
  );
}
