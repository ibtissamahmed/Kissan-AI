import React, { useEffect, useRef, useState } from "react";
import { ApiKeyModal } from "./components/ApiKeyModal";
import { DiagnosisScreen } from "./components/DiagnosisScreen";
import { HistoryDrawer } from "./components/HistoryDrawer";
import { HomeScreen } from "./components/HomeScreen";
import { HistoryIcon, KeyIcon, LeafLogoIcon } from "./components/Icons";
import {
  analyzePlantImageAndVoice,
  askFollowUpQuestion,
  synthesizeUrduSpeech,
} from "./services/geminiService";
import {
  DiagnosisResult,
  HistoryEntry,
  RecordedAudio,
  UploadedPlantImage,
} from "./types";
import { createSampleDiseasedLeafImage } from "./utils/image";
import {
  clearHistory,
  deleteHistoryItem,
  loadHistory,
  resolveActiveApiKey,
  saveDiagnosisToHistory,
} from "./utils/storage";

export const App: React.FC = () => {
  const [plantImage, setPlantImage] = useState<UploadedPlantImage | null>(null);
  const [recordedAudio, setRecordedAudio] = useState<RecordedAudio | null>(null);

  const [diagnosis, setDiagnosis] = useState<DiagnosisResult | null>(null);
  const [activeThumbOrImageUrl, setActiveThumbOrImageUrl] = useState<string | null>(null);
  const [isOfflineHistoryView, setIsOfflineHistoryView] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Spoken Audio State
  const [ttsAudioUrl, setTtsAudioUrl] = useState<string | null>(null);
  const [ttsMode, setTtsMode] = useState<"gemini" | "webspeech" | "loading">("webspeech");
  const [autoPlayToken, setAutoPlayToken] = useState(0);
  const prevTtsUrlRef = useRef<string | null>(null);

  // Follow-up Question State
  const [spokenScriptOverride, setSpokenScriptOverride] = useState<string | null>(null);
  const [followUpAnswerText, setFollowUpAnswerText] = useState<string | null>(null);
  const [isFollowUpLoading, setIsFollowUpLoading] = useState(false);
  const [followUpError, setFollowUpError] = useState("");

  // Modals / Drawers
  const [isApiKeyModalOpen, setIsApiKeyModalOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyEntries, setHistoryEntries] = useState<HistoryEntry[]>(() =>
    loadHistory()
  );
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  // Track connectivity for offline field UX
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const replaceTtsUrl = (nextUrl: string | null) => {
    if (prevTtsUrlRef.current) {
      URL.revokeObjectURL(prevTtsUrlRef.current);
    }
    prevTtsUrlRef.current = nextUrl;
    setTtsAudioUrl(nextUrl);
  };

  const generateAndPlaySpeech = async (apiKey: string, script: string) => {
    setTtsMode("loading");
    try {
      const audioUrl = await synthesizeUrduSpeech({
        apiKey,
        spokenUrduScript: script,
        voiceName: "Kore",
      });
      replaceTtsUrl(audioUrl);
      setTtsMode("gemini");
      setAutoPlayToken((t) => t + 1);
    } catch {
      // Automatic fallback to Web Speech API (ur-PK)
      replaceTtsUrl(null);
      setTtsMode("webspeech");
      setAutoPlayToken((t) => t + 1);
    }
  };

  const runDiagnosisPipeline = async (
    targetImage: UploadedPlantImage,
    targetAudio: RecordedAudio | null
  ) => {
    const { apiKey } = resolveActiveApiKey();
    if (!apiKey) {
      setErrorMsg(
        "معائنہ شروع کرنے سے پہلے اوپر بائیں جانب 'API Key سیٹنگز' میں اپنی Gemini API Key درج کریں۔"
      );
      setIsApiKeyModalOpen(true);
      return;
    }

    setErrorMsg("");
    setIsLoading(true);
    setSpokenScriptOverride(null);
    setFollowUpAnswerText(null);
    setFollowUpError("");
    setIsOfflineHistoryView(false);

    try {
      const result = await analyzePlantImageAndVoice({
        apiKey,
        imageBase64: targetImage.base64,
        imageMimeType: targetImage.mimeType,
        audioBase64: targetAudio?.base64,
        audioMimeType: targetAudio?.mimeType,
      });

      setDiagnosis(result);
      setActiveThumbOrImageUrl(targetImage.dataUrl);

      const updatedHistory = saveDiagnosisToHistory(
        targetImage.thumbnailDataUrl,
        result
      );
      setHistoryEntries(updatedHistory);
      setIsLoading(false);

      // Stage 2: Gemini TTS with automatic Web Speech fallback
      await generateAndPlaySpeech(apiKey, result.spoken_urdu_script);
    } catch (err) { console.error("DIAGNOSIS_ERR:", err);
      setIsLoading(false);
      const message = err instanceof Error ? err.message : "";
      if (message.toLowerCase().includes("api key") || message.includes("401") || message.includes("403")) {
        setErrorMsg("API Key درست نہیں ہے یا ختم ہو گئی ہے۔ براہِ کرم API Key سیٹنگز چیک کریں۔");
      } else if (!navigator.onLine) {
        setErrorMsg("اس وقت انٹرنیٹ دستیاب نہیں ہے۔ نئے معائنے کے لیے انٹرنیٹ ضروری ہے، البتہ آپ 'پچھلا ریکارڈ' آف لائن دیکھ سکتے ہیں۔");
      } else {
        setErrorMsg("تشخیص مکمل نہیں ہو سکی۔ براہِ کرم انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔");
      }
    }
  };

  const handleAnalyzeClick = () => {
    if (!plantImage) return;
    runDiagnosisPipeline(plantImage, recordedAudio);
  };

  const handleRunSampleDemo = async () => {
    const { apiKey } = resolveActiveApiKey();
    const sampleImg = await createSampleDiseasedLeafImage();
    setPlantImage(sampleImg);
    setRecordedAudio(null);

    if (!apiKey) {
      setErrorMsg(
        "نمونہ تصویر لوڈ ہو گئی ہے! مکمل اردو تشخیص اور آواز سننے کے لیے براہِ کرم Gemini API Key درج کریں۔"
      );
      setIsApiKeyModalOpen(true);
      return;
    }

    await runDiagnosisPipeline(sampleImg, null);
  };

  const handleFollowUpSubmit = async (followUpAudio: RecordedAudio) => {
    if (!plantImage || !diagnosis) return;
    const { apiKey } = resolveActiveApiKey();
    if (!apiKey) {
      setIsApiKeyModalOpen(true);
      return;
    }

    setFollowUpError("");
    setIsFollowUpLoading(true);
    try {
      const followUp = await askFollowUpQuestion({
        apiKey,
        imageBase64: plantImage.base64,
        imageMimeType: plantImage.mimeType,
        previousDiagnosis: diagnosis,
        audioBase64: followUpAudio.base64,
        audioMimeType: followUpAudio.mimeType,
      });

      setFollowUpAnswerText(followUp.answer_urdu);
      setSpokenScriptOverride(followUp.spoken_urdu_script);
      setIsFollowUpLoading(false);

      await generateAndPlaySpeech(apiKey, followUp.spoken_urdu_script);
    } catch {
      setIsFollowUpLoading(false);
      setFollowUpError("مزید سوال کا جواب حاصل نہیں ہو سکا، دوبارہ کوشش کریں۔");
    }
  };

  const handleSelectHistoryEntry = (entry: HistoryEntry) => {
    replaceTtsUrl(null);
    setDiagnosis(entry.diagnosis);
    setActiveThumbOrImageUrl(entry.thumbnailDataUrl);
    setSpokenScriptOverride(null);
    setFollowUpAnswerText(null);
    setFollowUpError("");
    setIsOfflineHistoryView(true);
    setTtsMode("webspeech");
    setAutoPlayToken((t) => t + 1);
  };

  const handleBackToHome = () => {
    replaceTtsUrl(null);
    setDiagnosis(null);
    setSpokenScriptOverride(null);
    setFollowUpAnswerText(null);
    setFollowUpError("");
    setIsOfflineHistoryView(false);
    setErrorMsg("");
  };

  return (
    <div className="min-h-screen bg-[#F7F9F5] text-[#1A261B]">
      {/* Sticky Mobile-First Header Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#1B5E20]/15 bg-white/95 shadow-xs backdrop-blur-xs">
        <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          {/* Right Side (RTL Start): App Title */}
          <button
            type="button"
            onClick={handleBackToHome}
            className="flex min-h-[48px] items-center gap-2 text-right"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1B5E20] text-white shadow-xs">
              <LeafLogoIcon className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-nastaliq text-base font-bold text-[#1B5E20] sm:text-lg">
                کسان اے آئی — فصلوں کا ڈاکٹر
              </h1>
              {!isOnline && (
                <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-[#E65100]">
                  آف لائن موڈ (ریکارڈ دستیاب ہے)
                </span>
              )}
            </div>
          </button>

          {/* Left Side (RTL End): History & API Key Settings */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#1B5E20]/25 bg-[#E8F5E9] px-3 text-sm font-bold text-[#1B5E20] hover:bg-[#DCEDD9]"
            >
              <HistoryIcon className="h-4 w-4 shrink-0" />
              <span>پچھلا ریکارڈ</span>
              {historyEntries.length > 0 && (
                <span className="rounded-full bg-[#1B5E20] px-1.5 py-0.5 text-xs text-white">
                  {historyEntries.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsApiKeyModalOpen(true)}
              className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-[#1A261B]/20 bg-white px-3 text-sm font-bold text-[#1A261B] hover:bg-gray-100"
            >
              <KeyIcon className="h-4 w-4 shrink-0 text-[#E65100]" />
              <span>API Key سیٹنگز</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto max-w-2xl px-3 py-4 sm:px-4 sm:py-6">
        {!diagnosis ? (
          <HomeScreen
            plantImage={plantImage}
            onImageChange={(img) => {
              setPlantImage(img);
              setErrorMsg("");
            }}
            recordedAudio={recordedAudio}
            onAudioChange={setRecordedAudio}
            onAnalyze={handleAnalyzeClick}
            onRunSampleDemo={handleRunSampleDemo}
            isLoading={isLoading}
            errorMsg={errorMsg}
          />
        ) : (
          <DiagnosisScreen
            diagnosis={diagnosis}
            imageDataUrl={activeThumbOrImageUrl}
            ttsAudioUrl={ttsAudioUrl}
            ttsMode={ttsMode}
            autoPlayToken={autoPlayToken}
            spokenScriptOverride={spokenScriptOverride}
            followUpAnswerText={followUpAnswerText}
            isFollowUpLoading={isFollowUpLoading}
            followUpError={followUpError}
            onSubmitFollowUp={handleFollowUpSubmit}
            onBackToHome={handleBackToHome}
            isOfflineView={isOfflineHistoryView}
          />
        )}
      </main>

      {/* Modals & Drawers */}
      <ApiKeyModal
        isOpen={isApiKeyModalOpen}
        onClose={() => setIsApiKeyModalOpen(false)}
        onSaved={() => setErrorMsg("")}
      />

      <HistoryDrawer
        isOpen={isHistoryOpen}
        entries={historyEntries}
        onClose={() => setIsHistoryOpen(false)}
        onSelectEntry={handleSelectHistoryEntry}
        onDeleteEntry={(id) => setHistoryEntries(deleteHistoryItem(id))}
        onClearAll={() => setHistoryEntries(clearHistory())}
      />
    </div>
  );
};

export default App;