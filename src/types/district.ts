export type DivisionId =
  | 'dhaka'
  | 'chattogram'
  | 'rajshahi'
  | 'khulna'
  | 'barishal'
  | 'sylhet'
  | 'rangpur'
  | 'mymensingh';

export interface DistrictPhoto {
  id: string;
  src: string;
  title: string;
  caption: string;
  location: string;
}

export interface DistrictVideo {
  title: string;
  duration: string;
  sourceLabel: string;
  youtubeId: string;
  posterSrc: string;
  synopsis: string;
}

export interface DistrictNotice {
  id: string;
  date: string;
  category: string;
  headline: string;
  summary: string;
}

export interface CropProductionItem {
  nameBn: string;
  category: string;
  productionMt: number;
  lossPercent: number;
  lossMt: number;
  usableMt: number;
  lossValueCroreBdt: number;
  extraUnitNote?: string;
  note: string;
}

export interface DistrictAgriculture {
  year: number;
  summaryBn: string;
  famousCrops: string[];
  totalProductionMt: number;
  totalLossMt: number;
  totalUsableMt: number;
  weightedLossPercent: number;
  totalLossValueCroreBdt: number;
  processingGapBn: string;
  crops: CropProductionItem[];
  newCrops: string[];
  newCropsDetail: string;
}

export interface DistrictData {
  id: string;
  nameEn: string;
  nameBn: string;
  division: DivisionId;
  divisionNameEn: string;
  divisionNameBn: string;
  lon: number;
  lat: number;
  established: string;
  areaKm2: number;
  populationBn: string;
  literacyRateBn: string;
  elevationFactor: number;
  featured: boolean;
  taglineBn: string;
  landmarkBn: string;
  agriculture: DistrictAgriculture;
  cultureBn: string;
  economyBn: string;
  photos: DistrictPhoto[];
  video: DistrictVideo;
  notices: DistrictNotice[];
}

export interface DivisionMeta {
  id: DivisionId;
  nameEn: string;
  nameBn: string;
  colorDark: string;
  colorLight: string;
  focusLon: number;
  focusLat: number;
}
