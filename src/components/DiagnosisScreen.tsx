import React, { useState } from "react";
import { DiagnosisResult, RecordedAudio, SeverityLevel } from "../types";
import { AudioPlayerCard } from "./AudioPlayerCard";
import {
  ArrowRightIcon,
  HomeRemedyIcon,
  LeafLogoIcon,
  ShieldCheckIcon,
  SprayIcon,
} from "./Icons";
import { VoiceRecorder } from "./VoiceRecorder";

interface DiagnosisScreenProps {
  diagnosis: DiagnosisResult;
  imageDataUrl: string | null;
  ttsAudioUrl: string | null;
  ttsMode: "gemini" | "webspeech" | "loading";
  autoPlayToken: number;
  spokenScriptOverride: string | null;
  followUpAnswerText: string | null;
  isFollowUpLoading: boolean;
  followUpError: string;
  onSubmitFollowUp: (audio: RecordedAudio) => void;
  onBackToHome: () => void;
  isOfflineView?: boolean;
}

function getSeverityStyle(severity: SeverityLevel): {
  bg: string;
  label: string;
} {
  switch (severity) {
    case "شدید":
      return { bg: "bg-[#C62828] text-white", label: "شدید" };
    case "درمیانی":
      return { bg: "bg-[#EF6C00] text-white", label: "درمیانی" };
    case "معمولی":
      return { bg: "bg-[#EF6C00] text-white", label: "معمولی" };
    case "صحت مند":
    default:
      return { bg: "bg-[#2E7D32] text-white", label: "صحت مند" };
  }
}

export const DiagnosisScreen: React.FC<DiagnosisScreenProps> = ({
  diagnosis,
  imageDataUrl,
  ttsAudioUrl,
  ttsMode,
  autoPlayToken,
  spokenScriptOverride,
  followUpAnswerText,
  isFollowUpLoading,
  followUpError,
  onSubmitFollowUp,
  onBackToHome,
  isOfflineView = false,
}) => {
  const [followUpAudio, setFollowUpAudio] = useState<RecordedAudio | null>(null);
  const severityBadge = getSeverityStyle(diagnosis.severity);
  const activeSpokenScript = spokenScriptOverride || diagnosis.spoken_urdu_script;

  const handleFollowUpSend = () => {
    if (!followUpAudio) return;
    onSubmitFollowUp(followUpAudio);
    setFollowUpAudio(null);
  };

  return (
    <div className="space-y-5 pb-6">
      {/* Top Back Button */}
      <button
        type="button"
        onClick={onBackToHome}
        className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#1B5E20]/25 bg-white px-5 text-lg font-bold text-[#1B5E20] shadow-xs hover:bg-[#E8F5E9]"
      >
        <ArrowRightIcon className="h-6 w-6" />
        <span>نئی فصل کا معائنہ کریں</span>
      </button>

      {/* Pinned Top Auto-Playing Spoken Urdu Audio Card */}
      <AudioPlayerCard
        spokenUrduScript={activeSpokenScript}
        ttsAudioUrl={ttsAudioUrl}
        ttsMode={ttsMode}
        autoPlayToken={autoPlayToken}
      />

      {/* Follow-up Answer Display (when farmer asked a follow-up question) */}
      {followUpAnswerText && (
        <section className="rounded-2xl border-2 border-[#E65100] bg-orange-50 p-4 shadow-xs">
          <h3 className="font-nastaliq text-xl font-bold text-[#E65100]">
            آپ کے مزید سوال کا جواب
          </h3>
          <p className="mt-2 font-nastaliq text-base leading-[2.2] text-[#1A261B]">
            {followUpAnswerText}
          </p>
        </section>
      )}

      {/* Card 1 — Disease Identification */}
      <section className="rounded-2xl border-2 border-[#1B5E20]/20 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2.5 border-b border-[#1B5E20]/15 pb-3 text-[#1B5E20]">
          <LeafLogoIcon className="h-7 w-7" />
          <h3 className="font-nastaliq text-xl font-bold">بیماری کی پہچان</h3>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {imageDataUrl && (
            <img
              src={imageDataUrl}
              alt={diagnosis.crop_name_urdu}
              className="h-28 w-28 shrink-0 rounded-2xl border border-black/15 object-cover"
            />
          )}

          <div className="flex-1 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="rounded-xl bg-[#E8F5E9] px-3.5 py-1 text-base font-bold text-[#1B5E20]">
                فصل: {diagnosis.crop_name_urdu}
              </span>
              <span
                className={`rounded-xl px-3.5 py-1 text-base font-bold ${severityBadge.bg}`}
              >
                شدت: {severityBadge.label}
              </span>
              <span className="rounded-xl bg-gray-100 px-3 py-1 text-sm font-bold text-[#1A261B]">
                یقین: {Math.round(diagnosis.confidence_percent)}%
              </span>
            </div>

            <h4 className="font-nastaliq text-2xl font-bold text-[#1A261B]">
              {diagnosis.disease_name_urdu}
            </h4>

            <p className="font-nastaliq text-base leading-[2.2] text-[#2F3D31]">
              {diagnosis.symptoms_observed_urdu}
            </p>
          </div>
        </div>
      </section>

      {/* Card 2 — Immediate Treatment Plan */}
      <section className="rounded-2xl border-2 border-[#1B5E20]/20 bg-white p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2.5 border-b border-[#1B5E20]/15 pb-3 text-[#1B5E20]">
          <SprayIcon className="h-7 w-7" />
          <h3 className="font-nastaliq text-xl font-bold">فوری علاج اور سپرے</h3>
        </div>
        <ul className="space-y-3">
          {diagnosis.treatment_steps_urdu.map((step, idx) => (
            <li
              key={idx}
              className="flex items-start gap-3 rounded-xl bg-[#F7F9F5] p-3.5"
            >
              <span className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1B5E20] text-sm font-bold text-white">
                {idx + 1}
              </span>
              <span className="font-nastaliq text-base leading-[2.2] text-[#1A261B]">
                {step}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Card 3 — Low-Cost Home or Local Remedy */}
      <section className="rounded-2xl border-2 border-[#8D6E63]/40 bg-[#FAF3E8] p-5 shadow-xs">
        <div className="mb-3 flex items-center gap-2.5 border-b border-[#8D6E63]/25 pb-3 text-[#5D4037]">
          <HomeRemedyIcon className="h-7 w-7" />
          <h3 className="font-nastaliq text-xl font-bold">
            سستا گھریلو اور دیسی علاج
          </h3>
        </div>
        <ul className="space-y-2.5">
          {diagnosis.home_remedy_urdu.map((remedy, idx) => (
            <li
              key={idx}
              className="flex items-start gap-2.5 rounded-xl bg-white/80 p-3.5"
            >
              <span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#8D6E63]" />
              <span className="font-nastaliq text-base leading-[2.2] text-[#3E2723]">
                {remedy}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Card 4 — Prevention Tip */}
      <section className="rounded-2xl border-2 border-[#2E7D32]/30 bg-[#E8F5E9] p-5 shadow-xs">
        <div className="mb-2 flex items-center gap-2.5 text-[#1B5E20]">
          <ShieldCheckIcon className="h-7 w-7" />
          <h3 className="font-nastaliq text-xl font-bold">
            آئندہ بچاؤ کی احتیاط
          </h3>
        </div>
        <p className="font-nastaliq text-base leading-[2.2] text-[#1A261B]">
          {diagnosis.prevention_tip_urdu}
        </p>
      </section>

      {/* Follow-Up Voice Question Bar (Available when live image is present) */}
      {!isOfflineView && (
        <section className="space-y-3 rounded-2xl border-2 border-[#E65100]/40 bg-white p-4 shadow-sm">
          <VoiceRecorder
            title="اسی فصل کے بارے میں مزید سوال پوچھیں"
            recordedAudio={followUpAudio}
            onAudioChange={setFollowUpAudio}
            disabled={isFollowUpLoading}
          />

          {followUpError && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-sm font-bold text-[#C62828]">
              {followUpError}
            </p>
          )}

          {followUpAudio && (
            <button
              type="button"
              onClick={handleFollowUpSend}
              disabled={isFollowUpLoading}
              className="flex min-h-[56px] w-full items-center justify-center rounded-xl bg-[#E65100] px-5 text-lg font-bold text-white shadow-md hover:bg-[#CC4700] disabled:opacity-60"
            >
              {isFollowUpLoading
                ? "جواب تیار ہو رہا ہے..."
                : "مزید سوال بھیجیں اور جواب سنیں"}
            </button>
          )}
        </section>
      )}
    </div>
  );
};