import { LegalEntityId, StandardWorkflowStatus, SignOffBlock } from "./master-workflow";

export type AssetCondition =
  "Brand New" | "Good Working" | "Fair" | "Needs Maintenance" | "Decommissioned / Disposed";

export type AssetCategory =
  | "IT Hardware"
  | "Office Furniture"
  | "Vehicles"
  | "Machinery & Power"
  | "Medical & Educational"
  | "Field Equipment";

export type DepreciationMethod = "Straight Line" | "Reducing Balance" | "None";

/** F27: Asset Registration Record */
export interface AssetRegistrationF27 {
  id: string;
  reference: string; // e.g. E2S-MW-F27-2025-001
  assetTag: string; // Unique QR/Barcode Label e.g. E2S-AST-0101
  entityId: LegalEntityId;
  description: string;
  category: AssetCategory;
  purchaseCost: number;
  currency: "MWK" | "USD";
  isCapitalized: boolean; // Computed: cost >= capitalizationThreshold
  purchaseDate: string;
  purchaseRecordRef: string; // Link to F01 / F08 / PO-2025-X
  serialNumber?: string;
  location: string;
  custodianId: string;
  custodianName: string;
  condition: AssetCondition;
  grantCode?: string; // Donor grant code if funded by grant
  donorOwnershipTerms:
    "Edunite2Serve" | "Donor Retained" | "Partner Transferred" | "Community Reversion";
  qrCodeLabel: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** F28: Asset Assignment & Return Record */
export interface AssetAssignmentF28 {
  id: string;
  reference: string; // e.g. E2S-MW-F28-2025-001
  entityId: LegalEntityId;
  assetId: string;
  assetTag: string;
  assetDescription: string;
  employeeId: string;
  employeeName: string;
  department: string;
  assignmentDate: string;
  expectedReturnDate?: string;
  actualReturnDate?: string;
  acceptedByEmployee: boolean;
  acceptedAt?: string;
  conditionAtAssignment: AssetCondition;
  conditionAtReturn?: AssetCondition;
  returned: boolean;
  notes: string;
  status:
    | "Assigned - Active"
    | "Pending Employee Acceptance"
    | "Returned & Verified"
    | "Unreturned - Exit Flag";
  signOff: SignOffBlock;
}

/** F29: Asset Disposal or Loss Record */
export interface AssetDisposalF29 {
  id: string;
  reference: string; // e.g. E2S-MW-F29-2025-001
  entityId: LegalEntityId;
  assetId: string;
  assetTag: string;
  description: string;
  disposalType:
    | "Scrap / Obsolete"
    | "Sold / Auctioned"
    | "Donated to Community"
    | "Lost / Stolen"
    | "Destroyed";
  originalCost: number;
  netBookValue: number;
  saleOrScrapProceeds?: number;
  currency: "MWK" | "USD";
  reason: string;
  evidenceFileName: string;
  requiresBoardApproval: boolean; // Cost > Board threshold (e.g., > MWK 5,000,000)
  requiresDonorConsent: boolean; // Grant ownership requires donor approval
  donorConsentObtained?: boolean;
  donorConsentRef?: string;
  incidentReportRef?: string; // If lost or stolen, links to incident report
  decision: "Approved" | "In Review" | "Declined";
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
  createdAt: string;
}

/** F40: Annual Physical Asset Verification & Depreciation Roll-Forward */
export interface PhysicalVerificationItem {
  assetId: string;
  assetTag: string;
  description: string;
  expectedLocation: string;
  found: boolean;
  scannedAt?: string | undefined;
  scannedBy?: string | undefined;
  conditionFound?: AssetCondition | undefined;
  notes?: string | undefined;
}

export interface UnregisteredAssetFound {
  id: string;
  temporaryTag: string;
  description: string;
  locationFound: string;
  estimatedCondition: AssetCondition;
  identifiedBy: string;
}

export interface AssetVerificationF40 {
  id: string;
  reference: string; // e.g. E2S-MW-F40-2025-001
  entityId: LegalEntityId;
  year: number;
  location: string;
  verificationDate: string;
  leadVerifier: string;
  itemsVerified: PhysicalVerificationItem[];
  unregisteredAssetsFound: UnregisteredAssetFound[];
  totalExpected: number;
  totalFound: number;
  totalMissing: number;
  // Depreciation & Cost Roll-Forward
  openingGrossCost: number;
  additionsCost: number;
  disposalsCost: number;
  closingGrossCost: number;
  openingAccumulatedDepreciation: number;
  depreciationChargePeriod: number;
  disposalsAccumulatedDepreciation: number;
  closingAccumulatedDepreciation: number;
  netBookValue: number;
  depreciationMethod: DepreciationMethod;
  usefulLifeYears: number;
  capitalizationThreshold: number;
  currency: "MWK" | "USD";
  reconciliationNotes: string;
  status: StandardWorkflowStatus;
  signOff: SignOffBlock;
}

export interface AssetSettingsConfig {
  capitalizationThresholdMWK: number;
  capitalizationThresholdUSD: number;
  boardDisposalThresholdMWK: number;
  defaultUsefulLifeYears: {
    itHardware: number;
    vehicles: number;
    officeFurniture: number;
    machineryPower: number;
    medicalEducational: number;
    fieldEquipment: number;
  };
  defaultDepreciationMethod: DepreciationMethod;
  defaultResidualValuePct: number;
}
