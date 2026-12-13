import { GoogleGenAI, Modality, Type } from "@google/genai";
import { DiagnosisResult, FollowUpResult } from "../types";
import { buildPlayableAudioUrl } from "../utils/audio";

export const KISSNAI_SYSTEM_INSTRUCTION =
  "You are KissanAI (کسان اے آئی), an expert Pakistani agricultural extension officer and plant pathologist who speaks warm, respectful, everyday Urdu understood by rural farmers across Punjab, Sindh, Khyber Pakhtunkhwa, and Balochistan. Examine the uploaded plant photo and listen to the farmer's optional Urdu voice recording. Identify the crop and diagnose any disease, pest infestation, or nutrient deficiency. Respond ONLY in valid JSON matching the requested schema. All text values MUST be written in clear, natural Urdu script avoiding complex English jargon. Where an agricultural chemical or active ingredient is necessary, write its common Pakistani market name in Urdu script. Keep spoken_urdu_script warm, reassuring, and conversational (60 to 90 words) as if speaking directly to a farmer.";

const DIAGNOSIS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    crop_name_urdu: { type: Type.STRING },
    disease_name_urdu: { type: Type.STRING },
    severity: {
      type: Type.STRING,
      enum: ["صحت مند", "معمولی", "درمیانی", "شدید"],
    },
    confidence_percent: { type: Type.NUMBER },
    symptoms_observed_urdu: { type: Type.STRING },
    treatment_steps_urdu: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    home_remedy_urdu: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    prevention_tip_urdu: { type: Type.STRING },
    spoken_urdu_script: { type: Type.STRING },
  },
  required: [
    "crop_name_urdu",
    "disease_name_urdu",
    "severity",
    "confidence_percent",
    "symptoms_observed_urdu",
    "treatment_steps_urdu",
    "home_remedy_urdu",
    "prevention_tip_urdu",
    "spoken_urdu_script",
  ],
};

const FOLLOWUP_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    answer_urdu: { type: Type.STRING },
    spoken_urdu_script: { type: Type.STRING },
  },
  required: ["answer_urdu", "spoken_urdu_script"],
};

function cleanJsonText(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("```")) {
    return trimmed
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "")
      .trim();
  }
  return trimmed;
}


const TEXT_MODELS = ["gemini-3.8-flash", "gemini-3.5-flash-lite"];
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts"];

type GenerateParams = Parameters<GoogleGenAI["models"]["generateContent"]>[0];

async function callWithFallback(
  ai: GoogleGenAI,
  models: string[],
  params: Omit<GenerateParams, "model">
): ReturnType<GoogleGenAI["models"]["generateContent"]> {
  let lastErr;
  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await ai.models.generateContent({ ...params, model });
      } catch (e) {
        lastErr = e;
        const msg = String(e);
        if (msg.includes("404")) break; // model gone: retrying it is pointless
        if (!/429|500|503|UNAVAILABLE/.test(msg)) throw e;
        await new Promise((r) => setTimeout(r, 1500));
      }
    }
  }
  throw lastErr;
}

export async function analyzePlantImageAndVoice(params: {
  apiKey: string;
  imageBase64: string;
  imageMimeType: string;
  audioBase64?: string;
  audioMimeType?: string;
}): Promise<DiagnosisResult> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });

  const parts: Array<
    | { text: string }
    | { inlineData: { mimeType: string; data: string } }
  > = [
    {
      inlineData: {
        mimeType: params.imageMimeType,
        data: params.imageBase64,
      },
    },
  ];

  if (params.audioBase64 && params.audioMimeType) {
    parts.push({
      inlineData: {
        mimeType: params.audioMimeType,
        data: params.audioBase64,
      },
    });
    parts.push({
      text: "کسان بھائی کی بھیجی ہوئی پودے کی تصویر اور اردو آڈیو سوال غور سے دیکھیں اور سنیں، اور مقررہ JSON فارمیٹ میں مکمل تشخیص اور علاج فراہم کریں۔",
    });
  } else {
    parts.push({
      text: "کسان بھائی کی بھیجی ہوئی پودے کی تصویر غور سے دیکھیں اور مقررہ JSON فارمیٹ میں مکمل تشخیص اور علاج فراہم کریں۔",
    });
  }

  const response = await callWithFallback(ai, TEXT_MODELS, {
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction: KISSNAI_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: DIAGNOSIS_RESPONSE_SCHEMA,
    },
  });

  const jsonText = cleanJsonText(response.text || "");
  if (!jsonText) {
    throw new Error("جیمنائی سے جواب موصول نہیں ہو سکا۔");
  }

  return JSON.parse(jsonText) as DiagnosisResult;
}

export async function askFollowUpQuestion(params: {
  apiKey: string;
  imageBase64: string;
  imageMimeType: string;
  previousDiagnosis: DiagnosisResult;
  audioBase64: string;
  audioMimeType: string;
}): Promise<FollowUpResult> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });

  const contextSummary = `پہلی تشخیص: فصل ${params.previousDiagnosis.crop_name_urdu}، بیماری ${params.previousDiagnosis.disease_name_urdu}، شدت ${params.previousDiagnosis.severity}۔ علامات: ${params.previousDiagnosis.symptoms_observed_urdu}`;

  const response = await callWithFallback(ai, TEXT_MODELS, {
    contents: [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: params.imageMimeType,
              data: params.imageBase64,
            },
          },
          {
            inlineData: {
              mimeType: params.audioMimeType,
              data: params.audioBase64,
            },
          },
          {
            text: `${contextSummary}\n\nکسان بھائی کا نیا اردو آڈیو سوال سنیں اور اسی پودے کی تصویر کے حوالے سے سادہ، واضح اور عملی اردو میں جواب دیں۔ spoken_urdu_script کو 45 سے 75 الفاظ میں گرمجوشی اور اپنائیت کے ساتھ لکھیں۔`,
          },
        ],
      },
    ],
    config: {
      systemInstruction: KISSNAI_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: FOLLOWUP_RESPONSE_SCHEMA,
    },
  });

  const jsonText = cleanJsonText(response.text || "");
  if (!jsonText) {
    throw new Error("مزید سوال کا جواب موصول نہیں ہو سکا۔");
  }

  return JSON.parse(jsonText) as FollowUpResult;
}

export async function synthesizeUrduSpeech(params: {
  apiKey: string;
  spokenUrduScript: string;
  voiceName?: "Kore" | "Puck";
}): Promise<string> {
  const ai = new GoogleGenAI({ apiKey: params.apiKey });

  const response = await callWithFallback(ai, TTS_MODELS, {
    contents: [
      {
        role: "user",
        parts: [{ text: params.spokenUrduScript }],
      },
    ],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: params.voiceName || "Kore",
          },
        },
      },
    },
  });

  const parts = response.candidates?.[0]?.content?.parts || [];
  const audioPart = parts.find((part) => part.inlineData?.data);
  const inlineData = audioPart?.inlineData;

  if (!inlineData?.data) {
    throw new Error("TTS آڈیو ڈیٹا موصول نہیں ہوا۔");
  }

  return buildPlayableAudioUrl(
    inlineData.data,
    inlineData.mimeType || "audio/L16;codec=pcm;rate=24000"
  );
}