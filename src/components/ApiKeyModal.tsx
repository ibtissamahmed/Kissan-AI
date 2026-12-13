import React, { useEffect, useState } from "react";
import { getStoredApiKey, resolveActiveApiKey, saveStoredApiKey } from "../utils/storage";
import { CloseIcon, KeyIcon } from "./Icons";

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export const ApiKeyModal: React.FC<ApiKeyModalProps> = ({ isOpen, onClose, onSaved }) => {
  const [inputKey, setInputKey] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  useEffect(() => {
    if (isOpen) {
      setInputKey(getStoredApiKey());
      setStatusMsg("");
    }
  }, [isOpen]);

  if (!isOpen) return null;
  const activeInfo = resolveActiveApiKey();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveStoredApiKey(inputKey);
    setStatusMsg("API Key محفوظ ہو گئی ہے!");
    onSaved();
    setTimeout(() => onClose(), 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs" role="dialog" aria-modal="true">
      <div className="w-full max-w-md rounded-2xl border-2 border-[#1B5E20]/25 bg-white p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between border-b border-gray-200 pb-3">
          <div className="flex items-center gap-2 text-[#1B5E20]">
            <KeyIcon className="h-6 w-6 text-[#E65100]" />
            <h2 className="font-nastaliq text-xl font-bold">Gemini API Key سیٹنگز</h2>
          </div>
          <button type="button" onClick={onClose} className="flex h-10 w-10 items-center justify-center rounded-xl text-gray-600 hover:bg-gray-100">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSave} className="space-y-4">
          <p className="text-sm text-[#4A594C]">فصلوں کی تشخیص اور اردو آواز کے لیے اپنی Google AI Studio کی Gemini API Key یہاں درج کریں۔</p>
          {activeInfo.source === "env" && <div className="rounded-xl bg-[#E8F5E9] p-3 text-xs font-bold text-[#1B5E20]">نوٹ: ماحول (Environment) میں پہلے سے ایک API Key موجود ہے۔</div>}
          <div>
            <label htmlFor="gemini-key-input" className="mb-1.5 block text-sm font-bold text-[#1A261B]">API Key</label>
            <input id="gemini-key-input" type="password" dir="ltr" value={inputKey} onChange={(e) => setInputKey(e.target.value)} placeholder="AIzaSy..." className="min-h-[50px] w-full rounded-xl border-2 border-[#1B5E20]/30 bg-[#F7F9F5] px-3.5 text-left font-mono text-sm text-[#1A261B] focus:border-[#1B5E20] focus:outline-none" />
          </div>
          {statusMsg && <p className="rounded-xl bg-[#E8F5E9] px-3 py-2 text-sm font-bold text-[#1B5E20]">{statusMsg}</p>}
          <div className="flex gap-2.5 pt-1">
            <button type="submit" className="flex min-h-[52px] flex-1 items-center justify-center rounded-xl bg-[#1B5E20] px-4 text-base font-bold text-white shadow-sm hover:bg-[#154919]">محفوظ کریں</button>
            <button type="button" onClick={onClose} className="flex min-h-[52px] items-center justify-center rounded-xl border border-gray-300 px-4 text-base font-bold text-gray-700 hover:bg-gray-100">منسوخ</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ApiKeyModal;
