
export interface BaseEntity {
  id: string;
  name: string;
  createdAt: number;
  score?: number; 
  level?: 'A' | 'B' | 'C';
  evaluation?: any;
  images?: string[];
  location?: { lat: number; lng: number };
}

export interface ScoreItem {
  name: string;
  maxScore: number;
  earnedScore: number;
  reason: string;
}

export interface EntityEvaluation {
  score: number;
  level: 'A' | 'B' | 'C';
  analysis: string;
  pros: string[];
  cons: string[];
  recommendation: string;
  isVetoed: boolean;
  scoreBreakdown?: ScoreItem[];
}

export interface DistrictData extends BaseEntity {
  type: 'district';
  region: string;
  communityCount500m: number;
  totalPopulation: number;
  largeCommunityCount500m: number;
  totalPopulation1km: number;
  propertyType: string;
  avgHousingPrice: number;
  avgBuildingAge: number;
  businessIndustries: string[];
  businessRichness: number;
  competitorCount: number;
}

export interface StreetData extends BaseEntity {
  type: 'street';
  districtId: string;
  flowType: string;
  flowSmoothness: string;
  entryEase: string;
  parkingEase: string;
  roadDistance: number;
  visibility: string;
  industries: string[];
  competitorCount: number;
}

export interface ShopData extends BaseEntity {
  type: 'shop';
  streetId: string;
  position: string;
  structure: string;
  area: number;
  areaMatch: string;
  width: number;
  steps: number;
  utilityMod: string;
  rentRatio: number;
  rentIncrease: string;
  rentFreePeriod: number;
  transferFee: number;
  visibility: string;
  accessibility: string;
  storeType: '大店' | '小店';
}

export interface InspectionRecord {
  timestamp: number;
  proofImage: string;
  note?: string;
}

export interface TrackingData {
  rentalStatus: '出租' | '转让' | '营业中';
  rentInfo: string;
  transferFeeInfo: string;
  landlordPhone: string;
  trackingStartDate: number;
  inspections: InspectionRecord[];
}

export interface SiteData extends BaseEntity {
  type: 'site';
  districtId: string;
  streetId: string;
  shopId: string;
  district: Partial<DistrictData>;
  street: Partial<StreetData>;
  shop: Partial<ShopData>;
  isTracking?: boolean;
  trackingData?: TrackingData;
}

export type EntityData = SiteData | DistrictData | StreetData | ShopData;

// Added missing interfaces for history logs and comparison results
export interface ActivityLog {
  id: string;
  timestamp: number;
  action: string;
  entityName: string;
  entityType: string;
}

export interface ComparisonResult {
  winner: string;
  reasoning: string;
  comparisonTable: {
    aspect: string;
    winner: string;
    detail: string;
  }[];
}
