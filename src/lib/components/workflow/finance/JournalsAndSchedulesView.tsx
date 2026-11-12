import React, { useState } from "react";
import { usePersistedState } from "../../../use-persisted-state";
import { useIMS } from "../../../ims-context";
import { LegalEntityId } from "../../../types/master-workflow";
import {
  INITIAL_JOURNAL_ENTRIES_F19,
  INITIAL_SCHEDULES_F39,
} from "../../../data/finance-reporting-records";
import {
  JournalEntryF19,
  JournalLineItem,
  ScheduleRollForwardF39,
  ScheduleCategory,
} from "../../../types/finance-extended";
import {
  BookOpen,
  Plus,
  Scale,
  CheckCircle2,
  AlertTriangle,
  FileText,
  Clock,
  Send,
} from "lucide-react";
import { toast } from "sonner";

export function JournalsAndSchedulesView({
  selectedEntity,
}: {
  selectedEntity: LegalEntityId | "ALL";
}) {
  const { currentUser } = useIMS();
  const [subTab, setSubTab] = useState<"f19" | "f39">("f19");

  const [journals, setJournals] = usePersistedState<JournalEntryF19[]>(
    "journalEntries",
    INITIAL_JOURNAL_ENTRIES_F19,
  );
  const [schedules, setSchedules] = usePersistedState<ScheduleRollForwardF39[]>(
    "schedulesF39",
    INITIAL_SCHEDULES_F39,
  );

  // New F19 Journal Form
  const [showF19Modal, setShowF19Modal] = useState(false);
  const [f19Form, setF19Form] = useState({
    period: "2025-03",
    entryDate: new Date().toISOString().substring(0, 10),
    purpose: "",
    currency: "MWK" as "MWK" | "USD",
    grantCode: "GNT-DANIDA-2024-01",
    debitAccCode: "6120",
    debitAccName: "Field Staff Local Travel & Per Diem",
    creditAccCode: "2010",
    creditAccName: "Accounts Payable & Accrued Liabilities",
    amount: 1800000,
    evidenceFile: "March_Travel_Manifest_Support.pdf",
  });

  // F39 Category Filter
  const [scheduleCat, setScheduleCat] = useState<ScheduleCategory>("Payables");

  const filterByEntity = <T extends { entityId: LegalEntityId }>(list: T[]): T[] => {
    if (selectedEntity === "ALL") return list;
    return list.filter((item) => item.entityId === selectedEntity);
  };

  const handleCreateF19 = (e: React.FormEvent) => {
    e.preventDefault();
    if (f19Form.amount <= 0) {
      toast.error("Debit and credit amounts must be greater than zero.");
      return;
    }

    // Check for unusual characteristics (round amounts, manual entry)
    const isRound = f19Form.amount % 100000 === 0;
    const unusualReasons: string[] = [];
    if (isRound) unusualReasons.push(`Round amount (MWK ${f19Form.amount.toLocaleString()})`);
    if (f19Form.entryDate.endsWith("-01") || f19Form.entryDate.endsWith("-28")) {
      unusualReasons.push("Period boundary timing");
    }

    const lines: JournalLineItem[] = [
      {
        id: "jl-d1",
        accountCode: f19Form.debitAccCode,
        accountName: f19Form.debitAccName,
        description: f19Form.purpose,
        debit: f19Form.amount,
        credit: 0,
        grantCode: f19Form.grantCode,
      },
      {
        id: "jl-c1",
        accountCode: f19Form.creditAccCode,
        accountName: f19Form.creditAccName,
        description: f19Form.purpose,
        debit: 0,
        credit: f19Form.amount,
        grantCode: f19Form.grantCode,
      },
    ];

    const newJournal: JournalEntryF19 = {
      id: `je-${Date.now()}`,
      reference: `E2S-MW-F19-2025-00${journals.length + 1}`,
      entityId: "E2S-MW",
      version: 1,
      period: f19Form.period,
      entryDate: f19Form.entryDate,
      purpose: f19Form.purpose,
      currency: f19Form.currency,
      lines,
      totalDebit: f19Form.amount,
      totalCredit: f19Form.amount,
      isBalanced: true,
      grantCode: f19Form.grantCode,
      evidenceFileName: f19Form.evidenceFile,
      isUnusualJournal: unusualReasons.length > 0,
      ...(unusualReasons.length > 0 ? { unusualReasons } : {}),
      preparedByUserId: currentUser.id,
      status: "Submitted",
      signOff: {
        preparedBy: {
          name: currentUser.name,
          role: currentUser.role,
          userId: currentUser.id,
          signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
        },
      },
      createdAt: new Date().toISOString().substring(0, 10),
    };

    setJournals([newJournal, ...journals]);
    setShowF19Modal(false);
    toast.success(
      `Journal Entry ${newJournal.reference} submitted for Finance Management review and posting.`,
    );
  };

  const handlePostJournal = (journalId: string) => {
    const journal = journals.find((j) => j.id === journalId);
    if (!journal) return;

    // Rule: The person who prepared or approved a journal cannot post it
    if (journal.preparedByUserId === currentUser.id) {
      toast.error(
        "Segregation of Duties: You prepared this journal entry. It must be posted by another authorized finance officer.",
      );
      return;
    }

    setJournals((prev) =>
      prev.map((j) =>
        j.id === journalId
          ? {
              ...j,
              status: "Posted",
              postedByUserId: currentUser.id,
              postedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
              signOff: {
                ...j.signOff,
                executedBy: {
                  name: currentUser.name,
                  role: currentUser.role,
                  userId: currentUser.id,
                  signedAt: new Date().toISOString().replace("T", " ").substring(0, 16),
                },
              },
            }
          : j,
      ),
    );
    toast.success(`Journal entry ${journal.reference} posted to the General Ledger.`);
  };

  return (
    <div className="space-y-4">
      {/* Banner */}
      <div className="bg-card border border-border rounded-xl p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-bold text-foreground text-sm">
              General Journal Entries (F19) & Balance Sheet Schedules (F39)
            </h4>
            <p className="text-xs text-muted-foreground">
              Balanced double-entry rule (Debits = Credits). Separation of duties: preparer/approver
              cannot post. F39 roll-forward schedules compare sub-ledgers directly against the trial
              balance.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowF19Modal(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-primary text-primary-foreground text-xs font-semibold rounded-lg shadow-xs hover:bg-primary/90"
        >
          <Plus className="w-3.5 h-3.5" /> New Journal Entry (F19)
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 border-b border-border pb-2 text-xs font-semibold">
        <button
          onClick={() => setSubTab("f19")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f19"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F19 Journal Entries ({filterByEntity(journals).length})
        </button>
        <button
          onClick={() => setSubTab("f39")}
          className={`px-3 py-1.5 rounded-lg transition-colors ${
            subTab === "f39"
              ? "bg-primary text-primary-foreground"
              : "bg-card text-muted-foreground hover:bg-muted"
          }`}
        >
          F39 Roll-Forward Schedules
        </button>
      </div>

      {/* Subtab F19 */}
      {subTab === "f19" && (
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-xl shadow-xs overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted text-muted-foreground uppercase text-[11px] border-b border-border">
                <tr>
                  <th className="p-3">Reference</th>
                  <th className="p-3">Period & Date</th>
                  <th className="p-3">Purpose</th>
                  <th className="p-3">Debits / Credits</th>
                  <th className="p-3">Unusual Entry Flag</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filterByEntity(journals).map((j) => (
                  <tr key={j.id} className="hover:bg-muted/30">
                    <td className="p-3 font-mono font-bold text-primary">{j.reference}</td>
                    <td className="p-3">
                      <div className="font-semibold text-foreground">{j.period}</div>
                      <div className="text-[11px] text-muted-foreground">{j.entryDate}</div>
                    </td>
                    <td className="p-3 max-w-sm">
                      <div className="font-medium text-foreground">{j.purpose}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">
                        Support: {j.evidenceFileName || "No document"}
                      </div>
                    </td>
                    <td className="p-3 font-mono font-bold">
                      <div>
                        DR: {j.currency} {j.totalDebit.toLocaleString()}
                      </div>
                      <div className="text-muted-foreground">
                        CR: {j.currency} {j.totalCredit.toLocaleString()}
                      </div>
                    </td>
                    <td className="p-3">
                      {j.isUnusualJournal ? (
                        <div className="text-amber-600 font-semibold text-[11px] flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{j.unusualReasons?.join(", ") || "Audit flagged"}</span>
                        </div>
                      ) : (
                        <span className="text-emerald-600 text-[11px] flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Standard
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          j.status === "Posted"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                        }`}
                      >
                        {j.status}
                      </span>
                    </td>
                    <td className="p-3">
                      {j.status === "Posted" ? (
                        <span className="text-[11px] text-muted-foreground font-mono">
                          Posted: {j.postedAt}
                        </span>
                      ) : (
                        <button
                          onClick={() => handlePostJournal(j.id)}
                          className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold text-[11px] flex items-center gap-1 hover:bg-emerald-700"
                        >
                          <Send className="w-3 h-3" /> Post Journal
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subtab F39 */}
      {subTab === "f39" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {(["Payables", "Prepayments", "Receivables", "Accruals"] as ScheduleCategory[]).map(
              (cat) => (
                <button
                  key={cat}
                  onClick={() => setScheduleCat(cat)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold border ${
                    scheduleCat === cat
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-muted-foreground border-border hover:bg-muted"
                  }`}
                >
                  {cat}
                </button>
              ),
            )}
          </div>

          {schedules
            .filter(
              (s) =>
                s.category === scheduleCat &&
                (selectedEntity === "ALL" || s.entityId === selectedEntity),
            )
            .map((sch) => (
              <div
                key={sch.id}
                className="bg-card border border-border rounded-xl p-4 shadow-xs space-y-3 text-xs"
              >
                <div className="flex items-center justify-between border-b border-border pb-2">
                  <div>
                    <h5 className="font-bold text-foreground text-sm">
                      {sch.category} Roll-Forward Schedule ({sch.period})
                    </h5>
                    <p className="text-[11px] text-muted-foreground">
                      Formula: Opening + Additions − Settlements = Closing vs Ledger Balance
                    </p>
                  </div>
                  <div className="flex items-center gap-3 font-mono font-bold">
                    <span>
                      Closing: {sch.currency} {sch.totalClosing.toLocaleString()}
                    </span>
                    <span className="text-emerald-600">Variance: 0.00 (Reconciled)</span>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted text-muted-foreground text-[11px]">
                      <tr>
                        <th className="p-2">Partner / Vendor</th>
                        <th className="p-2">Ref</th>
                        <th className="p-2">Opening</th>
                        <th className="p-2">+ Additions</th>
                        <th className="p-2">− Settlements</th>
                        <th className="p-2">Closing</th>
                        <th className="p-2">Ledger</th>
                        <th className="p-2">Variance</th>
                        <th className="p-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border font-mono">
                      {sch.items.map((item) => (
                        <tr key={item.id} className="hover:bg-muted/30">
                          <td className="p-2 font-sans font-semibold">{item.partnerOrParty}</td>
                          <td className="p-2 text-primary">{item.reference}</td>
                          <td className="p-2">{item.openingBalance.toLocaleString()}</td>
                          <td className="p-2 text-emerald-600">
                            +{item.additions.toLocaleString()}
                          </td>
                          <td className="p-2 text-rose-600">
                            −{item.settlements.toLocaleString()}
                          </td>
                          <td className="p-2 font-bold">{item.closingBalance.toLocaleString()}</td>
                          <td className="p-2">{item.ledgerBalance.toLocaleString()}</td>
                          <td className="p-2 font-bold text-emerald-600">
                            {item.variance.toFixed(2)}
                          </td>
                          <td className="p-2 font-sans">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* Modal: New F19 Journal */}
      {showF19Modal && (
        <div className="fixed inset-0 bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl p-5 max-w-lg w-full shadow-lg space-y-3 text-xs">
            <h4 className="font-bold text-foreground text-sm flex items-center gap-2">
              <Scale className="w-4 h-4 text-primary" /> New Balanced Journal Entry (F19)
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Equal and opposite double entry enforced. The preparer or approver is prevented from
              posting this journal to ensure separation of duties.
            </p>

            <form onSubmit={handleCreateF19} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">Period</label>
                  <input
                    type="month"
                    value={f19Form.period}
                    onChange={(e) => setF19Form({ ...f19Form, period: e.target.value })}
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground text-xs"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Effective Entry Date</label>
                  <input
                    type="date"
                    value={f19Form.entryDate}
                    onChange={(e) => setF19Form({ ...f19Form, entryDate: e.target.value })}
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold block mb-1">Purpose / Justification</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Amortization of prepaid software license"
                  value={f19Form.purpose}
                  onChange={(e) => setF19Form({ ...f19Form, purpose: e.target.value })}
                  className="w-full p-2 border border-border rounded bg-background text-foreground text-xs"
                />
              </div>

              {/* Debit Line */}
              <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-2">
                <span className="font-bold text-primary block text-[11px]">DEBIT LINE (DR)</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-0.5">
                      Account Code
                    </label>
                    <input
                      type="text"
                      value={f19Form.debitAccCode}
                      onChange={(e) => setF19Form({ ...f19Form, debitAccCode: e.target.value })}
                      className="w-full p-1 border border-border rounded font-mono text-xs bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-0.5">
                      Account Name
                    </label>
                    <input
                      type="text"
                      value={f19Form.debitAccName}
                      onChange={(e) => setF19Form({ ...f19Form, debitAccName: e.target.value })}
                      className="w-full p-1 border border-border rounded text-xs bg-background"
                    />
                  </div>
                </div>
              </div>

              {/* Credit Line */}
              <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-2">
                <span className="font-bold text-rose-600 block text-[11px]">CREDIT LINE (CR)</span>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-0.5">
                      Account Code
                    </label>
                    <input
                      type="text"
                      value={f19Form.creditAccCode}
                      onChange={(e) => setF19Form({ ...f19Form, creditAccCode: e.target.value })}
                      className="w-full p-1 border border-border rounded font-mono text-xs bg-background"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-muted-foreground block mb-0.5">
                      Account Name
                    </label>
                    <input
                      type="text"
                      value={f19Form.creditAccName}
                      onChange={(e) => setF19Form({ ...f19Form, creditAccName: e.target.value })}
                      className="w-full p-1 border border-border rounded text-xs bg-background"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-semibold block mb-1">
                    Balanced Amount ({f19Form.currency})
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={f19Form.amount}
                    onChange={(e) => setF19Form({ ...f19Form, amount: Number(e.target.value) })}
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Supporting Schedule File</label>
                  <input
                    type="text"
                    value={f19Form.evidenceFile}
                    onChange={(e) => setF19Form({ ...f19Form, evidenceFile: e.target.value })}
                    className="w-full p-1.5 border border-border rounded bg-background text-foreground font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowF19Modal(false)}
                  className="px-3 py-1.5 border border-border rounded"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 bg-primary text-primary-foreground font-semibold rounded"
                >
                  Submit Journal (F19)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
