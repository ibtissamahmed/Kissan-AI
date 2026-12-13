export type SeverityLevel = "صحت مند" | "معمولی" | "درمیانی" | "شدید";

export interface DiagnosisResult {
  crop_name_urdu: string;
  disease_name_urdu: string;
  severity: SeverityLevel;
  confidence_percent: number;
  symptoms_observed_urdu: string;
  treatment_steps_urdu: string[];
  home_remedy_urdu: string[];
  prevention_tip_urdu: string;
  spoken_urdu_script: string;
}

export interface FollowUpResult {
  answer_urdu: string;
  spoken_urdu_script: string;
}

export interface HistoryEntry {
  id: string;
  createdAt: string;
  thumbnailDataUrl: string;
  diagnosis: DiagnosisResult;
}

export interface RecordedAudio {
  blob: Blob;
  url: string;
  base64: string;
  mimeType: string;
  durationSec: number;
}

export interface UploadedPlantImage {
  dataUrl: string;
  base64: string;
  mimeType: string;
  thumbnailDataUrl: string;
}