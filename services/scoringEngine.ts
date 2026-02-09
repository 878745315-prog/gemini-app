
import { DistrictData, StreetData, ShopData, SiteData, EntityData, ComparisonResult } from "../types";

const getLevel = (score: number) => {
  if (score >= 85) return 'A';
  if (score >= 65) return 'B';
  return 'C';
};

export const scoreDistrict = (d: DistrictData) => {
  let s = 0;
  if (d.totalPopulation > 15000) s += 40; else s += 20;
  if (d.communityCount500m > 5) s += 30; else s += 10;
  s += (d.businessRichness || 0) * 5;
  const score = Math.min(s, 100);
  return { score, level: getLevel(score) };
};

export const scoreStreet = (s: StreetData) => {
  let score = 50;
  if (s.flowType.includes('生活')) score += 20;
  if (s.flowSmoothness === '双向通畅') score += 20;
  if (s.visibility === '无遮挡') score += 10;
  const final = Math.min(score, 100);
  return { score: final, level: getLevel(final) };
};

export const scoreShop = (sh: ShopData) => {
  let s = 40;
  if (sh.position === '金角') s += 40;
  else if (sh.position === '银边') s += 30;
  if (sh.width >= 6) s += 20;
  const final = Math.min(s, 100);
  return { score: final, level: getLevel(final) };
};

export const scoreSite = (site: SiteData) => {
  const d = scoreDistrict(site.district as any);
  const st = scoreStreet(site.street as any);
  const sh = scoreShop(site.shop as any);
  const avg = Math.floor((d.score + st.score + sh.score) / 3);
  return { score: avg, level: getLevel(avg) };
};

// Added rule-based comparison logic for the UI
export const compareEntitiesLocal = (e1: EntityData, e2: EntityData): ComparisonResult => {
    const s1 = e1.score || 0;
    const s2 = e2.score || 0;
    const winner = s1 >= s2 ? e1.name : e2.name;
    
    return {
        winner,
        reasoning: `${winner} 在 SOP 综合评分系统下表现更优。`,
        comparisonTable: [
            { aspect: '综合评分', winner: s1 >= s2 ? '样本 A' : '样本 B', detail: `A: ${s1} 分, B: ${s2} 分` },
            { aspect: '评定级别', winner: (e1.level || 'C') <= (e2.level || 'C') ? '样本 A' : '样本 B', detail: `A: ${e1.level}, B: ${e2.level}` }
        ]
    };
};
