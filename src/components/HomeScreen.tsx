import React, { useRef, useState } from "react";
import { RecordedAudio, UploadedPlantImage } from "../types";
import { processUploadedPlantFile } from "../utils/image";
import { PhotoUploadIcon, SearchPlantIcon } from "./Icons";
import { VoiceRecorder } from "./VoiceRecorder";

interface HomeScreenProps {
  plantImage: UploadedPlantImage | null;
  onImageChange: (img: UploadedPlantImage | null) => void;
  recordedAudio: RecordedAudio | null;
  onAudioChange: (audio: RecordedAudio | null) => void;
  onAnalyze: () => void;
  onRunSampleDemo: () => void;
  isLoading: boolean;
  errorMsg: string;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  plantImage,
  onImageChange,
  recordedAudio,
  onAudioChange,
  onAnalyze,
  onRunSampleDemo,
  isLoading,
  errorMsg,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [imageError, setImageError] = useState("");

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setImageError("");
    if (!file.type.startsWith("image/")) {
      setImageError("براہِ کرم صرف پودے کی تصویر منتخب کریں۔");
      return;
    }
    try {
      const processed = await processUploadedPlantFile(file);
      onImageChange(processed);
    } catch {
      setImageError("تصویر پڑھنے میں مسئلہ پیش آیا۔ کوئی دوسری تصویر آزمائیں۔");
    }
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[65vh] flex-col items-center justify-center rounded-3xl border-2 border-[#1B5E20]/20 bg-white p-8 text-center shadow-md">
        <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-[#E8F5E9] text-[#1B5E20] ring-8 ring-[#1B5E20]/10">
          <SearchPlantIcon className="h-12 w-12 animate-pulse" />
        </div>
        <h2 className="font-nastaliq text-2xl font-bold text-[#1B5E20]">
          آپ کی فصل کا معائنہ ہو رہا ہے، براہِ کرم انتظار کریں...
        </h2>
        <p className="mt-3 max-w-md text-base text-[#4A594C]">
          کسان اے آئی پودے کے پتوں کی علامات اور آپ کے سوال کا جائزہ لے کر اردو میں علاج تیار کر رہا ہے۔
        </p>
        <div className="mt-6 h-2.5 w-64 overflow-hidden rounded-full bg-[#E8F5E9]">
          <div className="h-full w-1/2 animate-[pulse_1.2s_ease-in-out_infinite] rounded-full bg-[#E65100]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Screen Title */}
      <div className="rounded-2xl bg-[#1B5E20] px-5 py-4 text-white shadow-sm">
        <h2 className="font-nastaliq text-2xl font-bold">
          فصل کا معائنہ کریں
        </h2>
        <p className="mt-1 text-sm text-green-100">
          متاثرہ پودے یا پتے کی صاف تصویر اپ لوڈ کریں اور فوری اردو مشورہ سنیں۔
        </p>
      </div>

      {/* Plant Photo Upload Card (File Upload Only — No Live Camera) */}
      <div className="rounded-2xl border-2 border-[#1B5E20]/25 bg-white p-4 shadow-xs">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            handleFileSelected(e.target.files?.[0]);
            e.target.value = "";
          }}
        />

        {!plantImage ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFileSelected(e.dataTransfer.files?.[0]);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-3 border-dashed p-6 text-center transition ${
              isDragging
                ? "border-[#E65100] bg-orange-50"
                : "border-[#1B5E20]/45 bg-[#F7F9F5] hover:bg-[#EEF5EA]"
            }`}
          >
            <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1B5E20] text-white shadow-sm">
              <PhotoUploadIcon className="h-9 w-9" />
            </div>
            <span className="flex min-h-[56px] w-full max-w-sm items-center justify-center rounded-xl bg-[#1B5E20] px-5 text-lg font-bold text-white shadow-md">
              پودے کی تصویر اپ لوڈ کریں
            </span>
            <p className="mt-3 text-sm font-medium text-[#4A594C]">
              اپنے موبائل کی گیلری سے تصویر منتخب کریں یا یہاں تصویر کھینچ کر چھوڑیں
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border-2 border-[#1B5E20]/30 bg-black/5">
              <img
                src={plantImage.dataUrl}
                alt="اپ لوڈ شدہ پودے کی تصویر"
                className="max-h-72 w-full object-contain"
              />
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1B5E20] bg-[#E8F5E9] px-5 text-lg font-bold text-[#1B5E20] transition hover:bg-[#DCEDD9]"
            >
              <PhotoUploadIcon className="h-6 w-6" />
              <span>تصویر تبدیل کریں</span>
            </button>
          </div>
        )}

        {imageError && (
          <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-[#C62828]">
            {imageError}
          </p>
        )}
      </div>

      {/* Optional Urdu Voice Question Recorder */}
      <VoiceRecorder
        title="اردو میں سوال پوچھیں — اختیاری"
        recordedAudio={recordedAudio}
        onAudioChange={onAudioChange}
      />

      {/* Global Error Message */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl border-2 border-[#C62828]/30 bg-red-50 p-4 text-base font-bold text-[#C62828]"
        >
          {errorMsg}
        </div>
      )}

      {/* Primary Action Button */}
      <button
        type="button"
        disabled={!plantImage}
        onClick={onAnalyze}
        className="flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl bg-[#E65100] px-6 text-xl font-bold text-white shadow-lg transition active:scale-[0.99] hover:bg-[#CC4700] disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-600 disabled:shadow-none"
      >
        <SearchPlantIcon className="h-7 w-7" />
        <span>بیماری کی تشخیص کریں</span>
      </button>

      {/* One-Click Sample Demo Button */}
      <div className="pt-1">
        <button
          type="button"
          onClick={onRunSampleDemo}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#1B5E20]/30 bg-white px-5 text-base font-bold text-[#1B5E20] shadow-xs transition hover:bg-[#E8F5E9]"
        >
          <span>نمونہ دیکھیں</span>
          <span className="text-sm font-normal text-[#4A594C]">
            (بیمار پتے کی مثال سے ٹیسٹ کریں)
          </span>
        </button>
      </div>
    </div>
  );
};