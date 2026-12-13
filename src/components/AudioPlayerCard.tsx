import React, { useEffect, useRef, useState } from "react";
import { speakWithWebSpeech, stopWebSpeech } from "../utils/audio";
import { SpeakerIcon, StopSquareIcon } from "./Icons";

interface AudioPlayerCardProps {
  spokenUrduScript: string;
  ttsAudioUrl: string | null;
  ttsMode: "gemini" | "webspeech" | "loading";
  autoPlayToken: number;
}

export const AudioPlayerCard: React.FC<AudioPlayerCardProps> = ({
  spokenUrduScript,
  ttsAudioUrl,
  ttsMode,
  autoPlayToken,
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [usingFallbackNotice, setUsingFallbackNotice] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const stopAllPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    stopWebSpeech();
    setIsPlaying(false);
  };

  const playAudioNow = async () => {
    stopAllPlayback();

    if (ttsAudioUrl && ttsMode === "gemini") {
      try {
        const audio = audioRef.current || new Audio();
        audioRef.current = audio;
        audio.src = ttsAudioUrl;
        audio.onplay = () => setIsPlaying(true);
        audio.onended = () => setIsPlaying(false);
        audio.onpause = () => setIsPlaying(false);
        audio.onerror = () => {
          setUsingFallbackNotice(true);
          speakWithWebSpeech(spokenUrduScript, {
            onStart: () => setIsPlaying(true),
            onEnd: () => setIsPlaying(false),
            onError: () => setIsPlaying(false),
          });
        };
        await audio.play();
        setUsingFallbackNotice(false);
        return;
      } catch {
        // Browser autoplay blocked or audio error -> seamless Web Speech fallback
        setUsingFallbackNotice(true);
      }
    }

    setUsingFallbackNotice(true);
    speakWithWebSpeech(spokenUrduScript, {
      onStart: () => setIsPlaying(true),
      onEnd: () => setIsPlaying(false),
      onError: () => setIsPlaying(false),
    });
  };

  useEffect(() => {
    if (ttsMode === "loading" || !spokenUrduScript) return;
    playAudioNow();
    return () => {
      stopAllPlayback();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlayToken, ttsAudioUrl, ttsMode]);

  return (
    <section
      aria-label="اردو صوتی ہدایت"
      className="rounded-2xl border-2 border-[#1B5E20] bg-[#1B5E20] p-4 text-white shadow-lg"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
            <SpeakerIcon className="h-7 w-7 text-white" />
          </div>
          <div>
            <h2 className="font-nastaliq text-xl font-bold leading-relaxed">
              ڈاکٹر کا اردو آڈیو مشورہ
            </h2>
            <p className="text-xs text-green-100">
              {ttsMode === "loading"
                ? "اردو آواز تیار ہو رہی ہے..."
                : usingFallbackNotice || ttsMode === "webspeech"
                  ? "فون کی اردو آواز (ur-PK) فعال ہے"
                  : "کسان اے آئی کی قدرتی اردو آواز"}
            </p>
          </div>
        </div>

        {/* Equalizer Animation */}
        <div
          className="flex h-9 items-end gap-1 rounded-xl bg-white/15 px-3 py-1.5"
          aria-hidden="true"
        >
          {[1, 2, 3, 4, 5].map((bar) => (
            <span
              key={bar}
              className={`w-1.5 rounded-full bg-[#A5D6A7] transition-all ${
                isPlaying ? "eq-bar h-6" : "h-2 opacity-60"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Spoken Script Display */}
      <p className="mb-4 rounded-xl bg-white/10 p-3.5 font-nastaliq text-base leading-[2.2] text-green-50">
        {spokenUrduScript}
      </p>

      {/* Large Outdoor Touch Controls */}
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={playAudioNow}
          disabled={ttsMode === "loading"}
          className="flex min-h-[56px] flex-1 items-center justify-center gap-2.5 rounded-xl bg-[#E65100] px-5 text-lg font-bold text-white shadow-md transition active:scale-[0.99] hover:bg-[#CC4700] disabled:opacity-60"
        >
          <SpeakerIcon className="h-6 w-6" />
          <span>دوبارہ سنیں</span>
        </button>

        <button
          type="button"
          onClick={stopAllPlayback}
          disabled={!isPlaying}
          className="flex min-h-[56px] items-center justify-center gap-2 rounded-xl bg-white px-5 text-lg font-bold text-[#1B5E20] shadow-md transition active:scale-[0.99] hover:bg-green-50 disabled:opacity-45"
        >
          <StopSquareIcon className="h-5 w-5" />
          <span>روکیں</span>
        </button>
      </div>
    </section>
  );
};