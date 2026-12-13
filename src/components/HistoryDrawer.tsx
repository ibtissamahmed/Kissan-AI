import React from "react";
import { HistoryEntry, SeverityLevel } from "../types";
import { CloseIcon, HistoryIcon, TrashIcon } from "./Icons";

interface HistoryDrawerProps {
  isOpen: boolean;
  entries: HistoryEntry[];
  onClose: () => void;
  onSelectEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

function getSeverityBadgeClass(severity: SeverityLevel): string {
  switch (severity) {
    case "شدید":
      return "bg-[#C62828] text-white";
    case "درمیانی":
    case "معمولی":
      return "bg-[#EF6C00] text-white";
    case "صحت مند":
    default:
      return "bg-[#2E7D32] text-white";
  }
}

function formatDateUrdu(iso: string): string {
  try {
    return new Intl.DateTimeFormat("ur-PK", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso.slice(0, 10);
  }
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  entries,
  onClose,
  onSelectEntry,
  onDeleteEntry,
  onClearAll,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
    >
      <div className="flex h-full w-full max-w-md flex-col bg-[#F7F9F5] shadow-2xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between bg-[#1B5E20] px-4 py-3 text-white">
          <div className="flex items-center gap-2.5">
            <HistoryIcon className="h-6 w-6" />
            <h2 id="history-drawer-title" className="font-nastaliq text-xl font-bold">
              پچھلا ریکارڈ
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-white/15 text-white hover:bg-white/25"
            aria-label="بند کریں"
          >
            <CloseIcon className="h-6 w-6" />
          </button>
        </div>

        {/* Offline Assurance Banner */}
        <div className="border-b border-[#1B5E20]/15 bg-[#E8F5E9] px-4 py-2.5 text-sm font-medium text-[#1B5E20]">
          آخری ۱۰ معائنے آپ کے فون میں محفوظ رہتے ہیں تاکہ کھیت میں انٹرنیٹ کے بغیر بھی دیکھے جا سکیں۔
        </div>

        {/* Entries List */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#1B5E20]/25 bg-white p-8 text-center">
              <HistoryIcon className="mb-3 h-12 w-12 text-[#1B5E20]/40" />
              <p className="font-nastaliq text-lg font-bold text-[#1A261B]">
                ابھی کوئی پرانا ریکارڈ موجود نہیں
              </p>
              <p className="mt-1 text-sm text-[#4A594C]">
                جب آپ کسی فصل کی تصویر کا معائنہ کریں گے تو اس کا نتیجہ یہاں محفوظ ہو جائے گا۔
              </p>
            </div>
          ) : (
            entries.map((entry) => (
              <div
                key={entry.id}
                className="flex items-stretch gap-3 rounded-2xl border border-[#1B5E20]/15 bg-white p-3 shadow-xs transition hover:border-[#1B5E20]/45"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectEntry(entry);
                    onClose();
                  }}
                  className="flex min-h-[56px] flex-1 items-center gap-3 text-right"
                >
                  <img
                    src={entry.thumbnailDataUrl}
                    alt={entry.diagnosis.crop_name_urdu}
                    className="h-20 w-20 shrink-0 rounded-xl border border-black/10 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-nastaliq text-base font-bold text-[#1B5E20]">
                        {entry.diagnosis.crop_name_urdu}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${getSeverityBadgeClass(
                          entry.diagnosis.severity
                        )}`}
                      >
                        {entry.diagnosis.severity}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-sm font-semibold text-[#1A261B]">
                      {entry.diagnosis.disease_name_urdu}
                    </p>
                    <p className="mt-1 text-xs text-[#5A6B5C]">
                      {formatDateUrdu(entry.createdAt)}
                    </p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteEntry(entry.id)}
                  className="flex min-h-[56px] min-w-[44px] items-center justify-center rounded-xl text-[#C62828] hover:bg-red-50"
                  aria-label="ریکارڈ حذف کریں"
                >
                  <TrashIcon className="h-5 w-5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Footer Clear Action */}
        {entries.length > 0 && (
          <div className="border-t border-[#1B5E20]/15 bg-white p-4">
            <button
              type="button"
              onClick={onClearAll}
              className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-xl border-2 border-[#C62828]/30 bg-red-50/70 text-base font-bold text-[#C62828] hover:bg-red-100"
            >
              <TrashIcon className="h-5 w-5" />
              تمام ریکارڈ صاف کریں
            </button>
          </div>
        )}
      </div>
    </div>
  );
};