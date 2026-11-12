import {
  AssetRegistrationF27,
  AssetAssignmentF28,
  AssetDisposalF29,
  AssetVerificationF40,
  AssetSettingsConfig,
} from "../types/assets-extended";

export const DEFAULT_ASSET_SETTINGS: AssetSettingsConfig = {
  capitalizationThresholdMWK: 500000, // < 500k MWK is treated as expense, not capitalized
  capitalizationThresholdUSD: 500,
  boardDisposalThresholdMWK: 5000000, // Disposals over 5M MWK need Board/ED sign-off
  defaultUsefulLifeYears: {
    itHardware: 3,
    vehicles: 5,
    officeFurniture: 7,
    machineryPower: 5,
    medicalEducational: 4,
    fieldEquipment: 3,
  },
  defaultDepreciationMethod: "Straight Line",
  defaultResidualValuePct: 5, // 5% residual value
};

export const INITIAL_ASSET_REGISTRATIONS_F27: AssetRegistrationF27[] = [];

export const INITIAL_ASSET_ASSIGNMENTS_F28: AssetAssignmentF28[] = [];

export const INITIAL_ASSET_DISPOSALS_F29: AssetDisposalF29[] = [];

export const INITIAL_ASSET_VERIFICATIONS_F40: AssetVerificationF40[] = [];
