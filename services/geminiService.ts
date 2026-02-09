
import { GoogleGenAI, Type } from "@google/genai";
import { DistrictData, StreetData, ShopData, SiteData, EntityData, EntityEvaluation } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// Defined the return structure for site evaluations
export interface SegmentedEvaluation {
  overallScore: number;
  overallLevel: string;
  overallSummary: string;
  districtEval: EntityEvaluation;
  streetEval: EntityEvaluation;
  shopEval: EntityEvaluation;
}

const EVAL_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    score: { type: Type.NUMBER },
    level: { type: Type.STRING },
    analysis: { type: Type.STRING },
    pros: { type: Type.ARRAY, items: { type: Type.STRING } },
    cons: { type: Type.ARRAY, items: { type: Type.STRING } },
    recommendation: { type: Type.STRING },
    isVetoed: { type: Type.BOOLEAN },
    scoreBreakdown: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          maxScore: { type: Type.NUMBER },
          earnedScore: { type: Type.NUMBER },
          reason: { type: Type.STRING }
        }
      }
    }
  }
};

export const evaluateSiteWithAI = async (site: SiteData): Promise<SegmentedEvaluation> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `请作为商业选址专家，评估以下方案：${JSON.stringify(site)}。基于早餐行业SOP打分。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.NUMBER },
          overallLevel: { type: Type.STRING },
          overallSummary: { type: Type.STRING },
          districtEval: EVAL_SCHEMA,
          streetEval: EVAL_SCHEMA,
          shopEval: EVAL_SCHEMA
        }
      }
    }
  });
  return JSON.parse(response.text);
};

// Added individual evaluation functions for standalone dimensions
export const evaluateDistrict = async (district: DistrictData): Promise<EntityEvaluation> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `请作为商业选址专家，评估以下商圈测量样本：${JSON.stringify(district)}。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: EVAL_SCHEMA
    }
  });
  return JSON.parse(response.text);
};

export const evaluateStreet = async (street: StreetData): Promise<EntityEvaluation> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `请作为商业选址专家，评估以下沿街测量样本：${JSON.stringify(street)}。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: EVAL_SCHEMA
    }
  });
  return JSON.parse(response.text);
};

export const evaluateShop = async (shop: ShopData): Promise<EntityEvaluation> => {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `请作为商业选址专家，评估以下商铺硬件样本：${JSON.stringify(shop)}。`,
    config: {
      responseMimeType: "application/json",
      responseSchema: EVAL_SCHEMA
    }
  });
  return JSON.parse(response.text);
};

export const compareEntitiesAI = async (e1: EntityData, e2: EntityData) => {
  const response = await ai.models.generateContent({
    model: "gemini-3-pro-preview",
    contents: `对比两套选址方案，给出优选结论。A: ${JSON.stringify(e1)}, B: ${JSON.stringify(e2)}`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          winner: { type: Type.STRING },
          reasoning: { type: Type.STRING },
          comparisonTable: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                aspect: { type: Type.STRING },
                winner: { type: Type.STRING },
                detail: { type: Type.STRING }
              }
            }
          }
        }
      }
    }
  });
  return JSON.parse(response.text);
};
