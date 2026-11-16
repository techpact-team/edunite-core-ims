import {
  PettyCashSettings,
  PettyCashVoucherF14,
  PettyCashCountF15,
  BankAccountWalletF38,
  SignatoryChangeRequestF17,
  BankReconciliationF16,
} from "../types/finance-extended";

export const INITIAL_PETTY_CASH_SETTINGS: PettyCashSettings[] = [
  {
    entityId: "E2S-MW",
    floatAmount: 500000,
    voucherCeiling: 50000,
    currency: "MWK",
    custodianId: "E2S-FIN-002",
    custodianName: "Chisomo Banda",
  },
  {
    entityId: "E2S-US",
    floatAmount: 1000,
    voucherCeiling: 100,
    currency: "USD",
    custodianId: "E2S-FIN-001",
    custodianName: "Tiyamike Phiri",
  },
];

export const INITIAL_PETTY_CASH_VOUCHERS_F14: PettyCashVoucherF14[] = [];

export const INITIAL_PETTY_CASH_COUNTS_F15: PettyCashCountF15[] = [];

export const INITIAL_BANK_ACCOUNTS_F38: BankAccountWalletF38[] = [];

export const INITIAL_SIGNATORY_CHANGES_F17: SignatoryChangeRequestF17[] = [];

export const INITIAL_BANK_RECONCILIATIONS_F16: BankReconciliationF16[] = [];
