import React, { useEffect, useRef, useState } from "react";
import { RecordedAudio } from "../types";
import { blobToBase64, getPreferredAudioMimeType } from "../utils/audio";
import { MicIcon, StopSquareIcon, TrashIcon } from "./Icons";

interface VoiceRecorderProps {
  title?: string;
  recordedAudio: RecordedAudio | null;
  onAudioChange: (audio: RecordedAudio | null) => void;
  disabled?: boolean;
}

function formatSeconds(total: number): string {
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export const VoiceRecorder: React.FC<VoiceRecorderProps> = ({
  title = "اردو میں سوال پوچھیں — اختیاری",
  recordedAudio,
  onAudioChange,
  disabled = false,
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const secondsRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const startRecording = async () => {
    setErrorMsg("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setErrorMsg("آپ کا براؤزر آواز ریکارڈ کرنے کی سہولت فراہم نہیں کرتا۔");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredMime = getPreferredAudioMimeType();
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      secondsRef.current = 0;
      setSeconds(0);

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const actualMime = recorder.mimeType || preferredMime || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: actualMime });
        if (blob.size === 0) {
          setErrorMsg("آواز محفوظ نہیں ہو سکی، دوبارہ کوشش کریں۔");
          setIsRecording(false);
          return;
        }

        const url = URL.createObjectURL(blob);
        const base64 = await blobToBase64(blob);
        onAudioChange({
          blob,
          url,
          base64,
          mimeType: actualMime.split(";")[0],
          durationSec: Math.max(1, secondsRef.current),
        });
        setIsRecording(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);

      timerRef.current = window.setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
        if (secondsRef.current >= 60) {
          recorder.stop();
        }
      }, 1000);
    } catch {
      setErrorMsg("مائیکروفون کی اجازت نہیں ملی۔ براہِ کرم براؤزر سیٹنگز سے مائیک کی اجازت دیں۔");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
  };

  const handleDelete = () => {
    if (recordedAudio?.url) {
      URL.revokeObjectURL(recordedAudio.url);
    }
    onAudioChange(null);
    setSeconds(0);
    setErrorMsg("");
  };

  return (
    <div className="rounded-2xl border-2 border-[#1B5E20]/20 bg-white p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h3 className="font-nastaliq text-lg font-bold text-[#1B5E20]">
          {title}
        </h3>
        {isRecording && (
          <div className="flex items-center gap-2 rounded-full bg-red-50 px-3 py-1 text-sm font-bold text-[#C62828] ring-1 ring-[#C62828]/30">
            <span className="h-3 w-3 animate-ping rounded-full bg-[#C62828]" />
            <span dir="ltr">{formatSeconds(seconds)}</span>
          </div>
        )}
      </div>

      {!recordedAudio ? (
        <button
          type="button"
          disabled={disabled}
          onClick={isRecording ? stopRecording : startRecording}
          className={`flex min-h-[58px] w-full items-center justify-center gap-3 rounded-xl px-5 text-lg font-bold shadow-sm transition active:scale-[0.99] disabled:opacity-50 ${
            isRecording
              ? "bg-[#C62828] text-white hover:bg-[#AD1F1F]"
              : "border-2 border-[#1B5E20] bg-[#E8F5E9] text-[#1B5E20] hover:bg-[#DCEDD9]"
          }`}
        >
          {isRecording ? (
            <>
              <StopSquareIcon className="h-6 w-6" />
              <span>ریکارڈنگ بند کریں</span>
            </>
          ) : (
            <>
              <MicIcon className="h-6 w-6" />
              <span>آواز ریکارڈ کریں</span>
            </>
          )}
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-[#1B5E20]/20 bg-[#F7F9F5] p-3">
          <div className="flex items-center justify-between gap-2 text-sm font-semibold text-[#1B5E20]">
            <span>آپ کا ریکارڈ شدہ سوال ({formatSeconds(recordedAudio.durationSec)})</span>
            <button
              type="button"
              onClick={handleDelete}
              disabled={disabled}
              className="flex min-h-[44px] items-center gap-1.5 rounded-lg bg-red-50 px-3 text-sm font-bold text-[#C62828] ring-1 ring-[#C62828]/25 hover:bg-red-100"
            >
              <TrashIcon className="h-4 w-4" />
              <span>حذف کریں</span>
            </button>
          </div>
          <audio
            controls
            src={recordedAudio.url}
            className="w-full"
          />
        </div>
      )}

      {errorMsg && (
        <p className="mt-2.5 rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-[#C62828]">
          {errorMsg}
        </p>
      )}
    </div>
  );
};