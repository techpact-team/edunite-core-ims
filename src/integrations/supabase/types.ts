export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      access_reviews: {
        Row: {
          created_at: string
          id: string
          quarter: string
          recent_changes: string | null
          reference: string
          role_combinations_broken: string | null
          signed_by_management: string | null
          signed_by_reviewer: string | null
          status: string
          user_count: number
        }
        Insert: {
          created_at?: string
          id?: string
          quarter?: string
          recent_changes?: string | null
          reference: string
          role_combinations_broken?: string | null
          signed_by_management?: string | null
          signed_by_reviewer?: string | null
          status?: string
          user_count?: number
        }
        Update: {
          created_at?: string
          id?: string
          quarter?: string
          recent_changes?: string | null
          reference?: string
          role_combinations_broken?: string | null
          signed_by_management?: string | null
          signed_by_reviewer?: string | null
          status?: string
          user_count?: number
        }
        Relationships: []
      }
      accounting_periods: {
        Row: {
          created_at: string
          end_date: string
          entity_id: string
          id: string
          locked: boolean
          locked_at: string | null
          locked_by: string | null
          period_month: number
          period_year: number
          start_date: string
          status: string
        }
        Insert: {
          created_at?: string
          end_date: string
          entity_id: string
          id?: string
          locked?: boolean
          locked_at?: string | null
          locked_by?: string | null
          period_month: number
          period_year: number
          start_date: string
          status?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          entity_id?: string
          id?: string
          locked?: boolean
          locked_at?: string | null
          locked_by?: string | null
          period_month?: number
          period_year?: number
          start_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounting_periods_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      acting_appointments: {
        Row: {
          acting_position_title: string
          acting_role: Database["public"]["Enums"]["app_role"]
          allowance_amount: number
          allowance_currency: string
          approved_by: string | null
          created_at: string
          created_by: string | null
          end_date: string
          id: string
          reference: string
          start_date: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          acting_position_title?: string
          acting_role: Database["public"]["Enums"]["app_role"]
          allowance_amount?: number
          allowance_currency?: string
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          end_date: string
          id?: string
          reference: string
          start_date: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          acting_position_title?: string
          acting_role?: Database["public"]["Enums"]["app_role"]
          allowance_amount?: number
          allowance_currency?: string
          approved_by?: string | null
          created_at?: string
          created_by?: string | null
          end_date?: string
          id?: string
          reference?: string
          start_date?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      activity_logs: {
        Row: {
          action: string
          created_at: string
          description: string
          id: string
          module: string
          related_ref: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          description?: string
          id?: string
          module?: string
          related_ref?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          description?: string
          id?: string
          module?: string
          related_ref?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      approval_authority_rules: {
        Row: {
          active: boolean
          amount_from: number
          amount_to: number | null
          approver_role: Database["public"]["Enums"]["app_role"]
          created_at: string
          currency: string
          form_code: string
          id: string
          reviewer_role: Database["public"]["Enums"]["app_role"] | null
          second_approver_required: boolean
          updated_at: string
        }
        Insert: {
          active?: boolean
          amount_from?: number
          amount_to?: number | null
          approver_role: Database["public"]["Enums"]["app_role"]
          created_at?: string
          currency?: string
          form_code: string
          id?: string
          reviewer_role?: Database["public"]["Enums"]["app_role"] | null
          second_approver_required?: boolean
          updated_at?: string
        }
        Update: {
          active?: boolean
          amount_from?: number
          amount_to?: number | null
          approver_role?: Database["public"]["Enums"]["app_role"]
          created_at?: string
          currency?: string
          form_code?: string
          id?: string
          reviewer_role?: Database["public"]["Enums"]["app_role"] | null
          second_approver_required?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      approval_thresholds: {
        Row: {
          amount_from: number
          amount_to: number
          approver_role: string
          currency: string
          form_type: string
          id: string
          reviewer_role: string
          second_approver: boolean
        }
        Insert: {
          amount_from?: number
          amount_to?: number
          approver_role?: string
          currency?: string
          form_type: string
          id?: string
          reviewer_role?: string
          second_approver?: boolean
        }
        Update: {
          amount_from?: number
          amount_to?: number
          approver_role?: string
          currency?: string
          form_type?: string
          id?: string
          reviewer_role?: string
          second_approver?: boolean
        }
        Relationships: []
      }
      asset_assignments: {
        Row: {
          accepted: boolean
          asset_id: string
          assigned_at: string
          assigned_by: string | null
          employee_id: string
          id: string
          returned: boolean
          returned_at: string | null
        }
        Insert: {
          accepted?: boolean
          asset_id: string
          assigned_at?: string
          assigned_by?: string | null
          employee_id: string
          id?: string
          returned?: boolean
          returned_at?: string | null
        }
        Update: {
          accepted?: boolean
          asset_id?: string
          assigned_at?: string
          assigned_by?: string | null
          employee_id?: string
          id?: string
          returned?: boolean
          returned_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asset_assignments_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_depreciation_records: {
        Row: {
          additions: number
          asset_id: string
          closing_accum_dep: number
          closing_cost: number
          created_at: string
          currency: string
          dep_expense: number
          disposals: number
          id: string
          net_book_value: number
          opening_accum_dep: number
          opening_cost: number
          period: string
        }
        Insert: {
          additions?: number
          asset_id: string
          closing_accum_dep?: number
          closing_cost?: number
          created_at?: string
          currency?: string
          dep_expense?: number
          disposals?: number
          id?: string
          net_book_value?: number
          opening_accum_dep?: number
          opening_cost?: number
          period?: string
        }
        Update: {
          additions?: number
          asset_id?: string
          closing_accum_dep?: number
          closing_cost?: number
          created_at?: string
          currency?: string
          dep_expense?: number
          disposals?: number
          id?: string
          net_book_value?: number
          opening_accum_dep?: number
          opening_cost?: number
          period?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_depreciation_records_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_disposals: {
        Row: {
          approval_level: string
          approver_id: string | null
          asset_id: string
          created_at: string
          currency: string
          disposal_value: number
          donor_consent: boolean
          evidence_storage_path: string | null
          id: string
          incident_report_opened: boolean
          reason: string
          reference: string
          status: string
        }
        Insert: {
          approval_level?: string
          approver_id?: string | null
          asset_id: string
          created_at?: string
          currency?: string
          disposal_value?: number
          donor_consent?: boolean
          evidence_storage_path?: string | null
          id?: string
          incident_report_opened?: boolean
          reason?: string
          reference: string
          status?: string
        }
        Update: {
          approval_level?: string
          approver_id?: string | null
          asset_id?: string
          created_at?: string
          currency?: string
          disposal_value?: number
          donor_consent?: boolean
          evidence_storage_path?: string | null
          id?: string
          incident_report_opened?: boolean
          reason?: string
          reference?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_disposals_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_returns: {
        Row: {
          asset_id: string
          condition: string
          employee_id: string
          id: string
          notes: string | null
          returned_at: string
        }
        Insert: {
          asset_id: string
          condition?: string
          employee_id: string
          id?: string
          notes?: string | null
          returned_at?: string
        }
        Update: {
          asset_id?: string
          condition?: string
          employee_id?: string
          id?: string
          notes?: string | null
          returned_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_returns_asset_id_fkey"
            columns: ["asset_id"]
            isOneToOne: false
            referencedRelation: "assets"
            referencedColumns: ["id"]
          },
        ]
      }
      asset_verifications: {
        Row: {
          assets_extra: number
          assets_found: number
          assets_not_found: number
          counted_by: string | null
          created_at: string
          entity_id: string | null
          id: string
          location: string
          reference: string
          scheduled_date: string
          status: string
        }
        Insert: {
          assets_extra?: number
          assets_found?: number
          assets_not_found?: number
          counted_by?: string | null
          created_at?: string
          entity_id?: string | null
          id?: string
          location?: string
          reference: string
          scheduled_date: string
          status?: string
        }
        Update: {
          assets_extra?: number
          assets_found?: number
          assets_not_found?: number
          counted_by?: string | null
          created_at?: string
          entity_id?: string | null
          id?: string
          location?: string
          reference?: string
          scheduled_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "asset_verifications_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      assets: {
        Row: {
          asset_id: string
          assigned_employee_id: string | null
          category: string
          condition: string
          created_at: string
          currency: string
          custodian: string | null
          description: string
          donor_ownership_terms: string | null
          entity_id: string | null
          funding_source: string | null
          grant_id: string | null
          id: string
          location: string | null
          purchase_cost: number
          purchase_date: string | null
          purchase_record_ref: string | null
          status: string
          updated_at: string
        }
        Insert: {
          asset_id: string
          assigned_employee_id?: string | null
          category?: string
          condition?: string
          created_at?: string
          currency?: string
          custodian?: string | null
          description?: string
          donor_ownership_terms?: string | null
          entity_id?: string | null
          funding_source?: string | null
          grant_id?: string | null
          id?: string
          location?: string | null
          purchase_cost?: number
          purchase_date?: string | null
          purchase_record_ref?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          asset_id?: string
          assigned_employee_id?: string | null
          category?: string
          condition?: string
          created_at?: string
          currency?: string
          custodian?: string | null
          description?: string
          donor_ownership_terms?: string | null
          entity_id?: string | null
          funding_source?: string | null
          grant_id?: string | null
          id?: string
          location?: string | null
          purchase_cost?: number
          purchase_date?: string | null
          purchase_record_ref?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assets_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "assets_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_access_logs: {
        Row: {
          accessed_at: string
          action: string
          auditor_id: string
          id: string
          record_ref: string
        }
        Insert: {
          accessed_at?: string
          action?: string
          auditor_id: string
          id?: string
          record_ref?: string
        }
        Update: {
          accessed_at?: string
          action?: string
          auditor_id?: string
          id?: string
          record_ref?: string
        }
        Relationships: []
      }
      audit_findings: {
        Row: {
          action: string | null
          cause: string | null
          created_at: string
          criteria: string | null
          due_date: string | null
          finding: string
          id: string
          impact: string | null
          original_due_date: string | null
          owner_id: string | null
          reference: string
          response: string | null
          risk_level: string
          status: string
          updated_at: string
        }
        Insert: {
          action?: string | null
          cause?: string | null
          created_at?: string
          criteria?: string | null
          due_date?: string | null
          finding?: string
          id?: string
          impact?: string | null
          original_due_date?: string | null
          owner_id?: string | null
          reference: string
          response?: string | null
          risk_level?: string
          status?: string
          updated_at?: string
        }
        Update: {
          action?: string | null
          cause?: string | null
          created_at?: string
          criteria?: string | null
          due_date?: string | null
          finding?: string
          id?: string
          impact?: string | null
          original_due_date?: string | null
          owner_id?: string | null
          reference?: string
          response?: string | null
          risk_level?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: string
          id: string
          record_ref: string
          record_type: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: string
          id?: string
          record_ref?: string
          record_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: string
          id?: string
          record_ref?: string
          record_type?: string
        }
        Relationships: []
      }
      audit_readiness_assessments: {
        Row: {
          bank_check: string | null
          created_at: string
          entity_id: string | null
          governance_check: string | null
          grants_check: string | null
          id: string
          ledger_check: string | null
          payroll_assets_check: string | null
          prior_findings_check: string | null
          reference: string
          requests_check: string | null
          result: string
        }
        Insert: {
          bank_check?: string | null
          created_at?: string
          entity_id?: string | null
          governance_check?: string | null
          grants_check?: string | null
          id?: string
          ledger_check?: string | null
          payroll_assets_check?: string | null
          prior_findings_check?: string | null
          reference: string
          requests_check?: string | null
          result?: string
        }
        Update: {
          bank_check?: string | null
          created_at?: string
          entity_id?: string | null
          governance_check?: string | null
          grants_check?: string | null
          id?: string
          ledger_check?: string | null
          payroll_assets_check?: string | null
          prior_findings_check?: string | null
          reference?: string
          requests_check?: string | null
          result?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_readiness_assessments_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_request_documents: {
        Row: {
          audit_request_id: string
          id: string
          storage_path: string
          uploaded_at: string
          uploaded_by: string | null
          version: number
        }
        Insert: {
          audit_request_id: string
          id?: string
          storage_path: string
          uploaded_at?: string
          uploaded_by?: string | null
          version?: number
        }
        Update: {
          audit_request_id?: string
          id?: string
          storage_path?: string
          uploaded_at?: string
          uploaded_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "audit_request_documents_audit_request_id_fkey"
            columns: ["audit_request_id"]
            isOneToOne: false
            referencedRelation: "audit_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_requests: {
        Row: {
          auditor_confirmation_path: string | null
          created_at: string
          due_date: string | null
          entity_id: string | null
          id: string
          owner_id: string | null
          preparer_id: string | null
          reference: string
          request_text: string
          reviewer_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          auditor_confirmation_path?: string | null
          created_at?: string
          due_date?: string | null
          entity_id?: string | null
          id?: string
          owner_id?: string | null
          preparer_id?: string | null
          reference: string
          request_text?: string
          reviewer_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          auditor_confirmation_path?: string | null
          created_at?: string
          due_date?: string | null
          entity_id?: string | null
          id?: string
          owner_id?: string | null
          preparer_id?: string | null
          reference?: string
          request_text?: string
          reviewer_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_requests_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      backup_test_logs: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          result: string
          test_date: string
          test_type: string
          tested_by: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          result?: string
          test_date: string
          test_type?: string
          tested_by?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          result?: string
          test_date?: string
          test_type?: string
          tested_by?: string | null
        }
        Relationships: []
      }
      bank_accounts: {
        Row: {
          account_name: string
          account_number_full_encrypted: string | null
          account_number_masked: string
          account_type: string
          auditor_confirmation_contact: string | null
          bank_name: string
          created_at: string
          currency: string
          entity_id: string
          id: string
          status: string
          updated_at: string
        }
        Insert: {
          account_name: string
          account_number_full_encrypted?: string | null
          account_number_masked?: string
          account_type?: string
          auditor_confirmation_contact?: string | null
          bank_name: string
          created_at?: string
          currency?: string
          entity_id: string
          id?: string
          status?: string
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number_full_encrypted?: string | null
          account_number_masked?: string
          account_type?: string
          auditor_confirmation_contact?: string | null
          bank_name?: string
          created_at?: string
          currency?: string
          entity_id?: string
          id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_accounts_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_reconciliations: {
        Row: {
          adjustments: number
          bank_account_id: string
          created_at: string
          currency: string
          deposits_in_transit: number
          id: string
          ledger_balance: number
          outstanding_payments: number
          period_month: number
          period_year: number
          prepared_by: string | null
          reference: string
          statement_balance: number
          statement_storage_path: string | null
          status: string
          updated_at: string
        }
        Insert: {
          adjustments?: number
          bank_account_id: string
          created_at?: string
          currency?: string
          deposits_in_transit?: number
          id?: string
          ledger_balance?: number
          outstanding_payments?: number
          period_month: number
          period_year: number
          prepared_by?: string | null
          reference: string
          statement_balance?: number
          statement_storage_path?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          adjustments?: number
          bank_account_id?: string
          created_at?: string
          currency?: string
          deposits_in_transit?: number
          id?: string
          ledger_balance?: number
          outstanding_payments?: number
          period_month?: number
          period_year?: number
          prepared_by?: string | null
          reference?: string
          statement_balance?: number
          statement_storage_path?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_reconciliations_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_signatories: {
        Row: {
          active: boolean
          bank_account_id: string
          board_approval_reference: string | null
          board_approved: boolean
          created_at: string
          id: string
          name: string
          role: string
          user_id: string | null
        }
        Insert: {
          active?: boolean
          bank_account_id: string
          board_approval_reference?: string | null
          board_approved?: boolean
          created_at?: string
          id?: string
          name?: string
          role?: string
          user_id?: string | null
        }
        Update: {
          active?: boolean
          bank_account_id?: string
          board_approval_reference?: string | null
          board_approved?: boolean
          created_at?: string
          id?: string
          name?: string
          role?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bank_signatories_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      bank_transactions: {
        Row: {
          amount: number
          bank_account_id: string
          created_at: string
          currency: string
          direction: string
          id: string
          matched: boolean
          reconciled: boolean
          reference: string | null
          transaction_date: string
        }
        Insert: {
          amount?: number
          bank_account_id: string
          created_at?: string
          currency?: string
          direction?: string
          id?: string
          matched?: boolean
          reconciled?: boolean
          reference?: string | null
          transaction_date: string
        }
        Update: {
          amount?: number
          bank_account_id?: string
          created_at?: string
          currency?: string
          direction?: string
          id?: string
          matched?: boolean
          reconciled?: boolean
          reference?: string | null
          transaction_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "bank_transactions_bank_account_id_fkey"
            columns: ["bank_account_id"]
            isOneToOne: false
            referencedRelation: "bank_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_allocations: {
        Row: {
          allocated_at: string
          allocated_by: string | null
          amount: number
          budget_line_id: string
          currency: string
          id: string
          notes: string | null
        }
        Insert: {
          allocated_at?: string
          allocated_by?: string | null
          amount?: number
          budget_line_id: string
          currency?: string
          id?: string
          notes?: string | null
        }
        Update: {
          allocated_at?: string
          allocated_by?: string | null
          amount?: number
          budget_line_id?: string
          currency?: string
          id?: string
          notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "budget_allocations_budget_line_id_fkey"
            columns: ["budget_line_id"]
            isOneToOne: false
            referencedRelation: "budget_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_commitments: {
        Row: {
          amount: number
          budget_line_id: string
          committed_at: string
          currency: string
          financial_request_id: string | null
          id: string
        }
        Insert: {
          amount?: number
          budget_line_id: string
          committed_at?: string
          currency?: string
          financial_request_id?: string | null
          id?: string
        }
        Update: {
          amount?: number
          budget_line_id?: string
          committed_at?: string
          currency?: string
          financial_request_id?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_commitments_budget_line_id_fkey"
            columns: ["budget_line_id"]
            isOneToOne: false
            referencedRelation: "budget_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_commitments_financial_request_id_fkey"
            columns: ["financial_request_id"]
            isOneToOne: false
            referencedRelation: "financial_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_lines: {
        Row: {
          active: boolean
          allocated_amount: number
          available_amount: number
          code: string
          committed_amount: number
          created_at: string
          currency: string
          department_id: string | null
          description: string
          donor_restricted: boolean
          entity_id: string
          fiscal_year: number
          grant_id: string | null
          id: string
          spent_amount: number
          updated_at: string
        }
        Insert: {
          active?: boolean
          allocated_amount?: number
          available_amount?: number
          code: string
          committed_amount?: number
          created_at?: string
          currency?: string
          department_id?: string | null
          description?: string
          donor_restricted?: boolean
          entity_id: string
          fiscal_year: number
          grant_id?: string | null
          id?: string
          spent_amount?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          allocated_amount?: number
          available_amount?: number
          code?: string
          committed_amount?: number
          created_at?: string
          currency?: string
          department_id?: string | null
          description?: string
          donor_restricted?: boolean
          entity_id?: string
          fiscal_year?: number
          grant_id?: string | null
          id?: string
          spent_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_lines_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_lines_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      budget_reallocations: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          currency: string
          donor_approval_reference: string | null
          entity_id: string | null
          from_budget_line_id: string
          id: string
          reference: string
          status: string
          to_budget_line_id: string
          updated_at: string
        }
        Insert: {
          amount?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          donor_approval_reference?: string | null
          entity_id?: string | null
          from_budget_line_id: string
          id?: string
          reference: string
          status?: string
          to_budget_line_id: string
          updated_at?: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          donor_approval_reference?: string | null
          entity_id?: string | null
          from_budget_line_id?: string
          id?: string
          reference?: string
          status?: string
          to_budget_line_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "budget_reallocations_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_reallocations_from_budget_line_id_fkey"
            columns: ["from_budget_line_id"]
            isOneToOne: false
            referencedRelation: "budget_lines"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "budget_reallocations_to_budget_line_id_fkey"
            columns: ["to_budget_line_id"]
            isOneToOne: false
            referencedRelation: "budget_lines"
            referencedColumns: ["id"]
          },
        ]
      }
      business_records: {
        Row: {
          amount: number
          created_at: string
          created_by: string
          currency: string
          current_owner_id: string | null
          current_version: number
          decided_at: string | null
          department_id: string | null
          entity_id: string | null
          executed_at: string | null
          filed_at: string | null
          form_code: string
          form_name: string
          id: string
          locked_at: string | null
          payload: Json
          reference: string
          status: string
          submitted_at: string | null
          updated_at: string
          void_reason: string | null
          voided: boolean
          voided_at: string | null
          voided_by: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          created_by: string
          currency?: string
          current_owner_id?: string | null
          current_version?: number
          decided_at?: string | null
          department_id?: string | null
          entity_id?: string | null
          executed_at?: string | null
          filed_at?: string | null
          form_code: string
          form_name: string
          id?: string
          locked_at?: string | null
          payload?: Json
          reference: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
          void_reason?: string | null
          voided?: boolean
          voided_at?: string | null
          voided_by?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string
          currency?: string
          current_owner_id?: string | null
          current_version?: number
          decided_at?: string | null
          department_id?: string | null
          entity_id?: string | null
          executed_at?: string | null
          filed_at?: string | null
          form_code?: string
          form_name?: string
          id?: string
          locked_at?: string | null
          payload?: Json
          reference?: string
          status?: string
          submitted_at?: string | null
          updated_at?: string
          void_reason?: string | null
          voided?: boolean
          voided_at?: string | null
          voided_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_records_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_records_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_advance_retirements: {
        Row: {
          cash_advance_id: string
          cash_returned: number
          currency: string
          id: string
          notes: string | null
          retired_at: string
          retired_by: string | null
          supported_expenses: number
        }
        Insert: {
          cash_advance_id: string
          cash_returned?: number
          currency?: string
          id?: string
          notes?: string | null
          retired_at?: string
          retired_by?: string | null
          supported_expenses?: number
        }
        Update: {
          cash_advance_id?: string
          cash_returned?: number
          currency?: string
          id?: string
          notes?: string | null
          retired_at?: string
          retired_by?: string | null
          supported_expenses?: number
        }
        Relationships: [
          {
            foreignKeyName: "cash_advance_retirements_cash_advance_id_fkey"
            columns: ["cash_advance_id"]
            isOneToOne: false
            referencedRelation: "cash_advances"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_advances: {
        Row: {
          amount_issued: number
          created_at: string
          currency: string
          entity_id: string | null
          id: string
          issue_date: string
          outstanding_balance: number
          recipient_id: string
          reference: string
          retirement_deadline: string
          status: string
          updated_at: string
        }
        Insert: {
          amount_issued?: number
          created_at?: string
          currency?: string
          entity_id?: string | null
          id?: string
          issue_date: string
          outstanding_balance?: number
          recipient_id: string
          reference: string
          retirement_deadline: string
          status?: string
          updated_at?: string
        }
        Update: {
          amount_issued?: number
          created_at?: string
          currency?: string
          entity_id?: string | null
          id?: string
          issue_date?: string
          outstanding_balance?: number
          recipient_id?: string
          reference?: string
          retirement_deadline?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_advances_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_review_samples: {
        Row: {
          amount: number
          compliance_review_id: string
          currency: string
          id: string
          notes: string | null
          record_ref: string
          result: string
        }
        Insert: {
          amount?: number
          compliance_review_id: string
          currency?: string
          id?: string
          notes?: string | null
          record_ref?: string
          result?: string
        }
        Update: {
          amount?: number
          compliance_review_id?: string
          currency?: string
          id?: string
          notes?: string | null
          record_ref?: string
          result?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_review_samples_compliance_review_id_fkey"
            columns: ["compliance_review_id"]
            isOneToOne: false
            referencedRelation: "compliance_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      compliance_reviews: {
        Row: {
          created_at: string
          entity_id: string | null
          full_transaction_list: string | null
          id: string
          quarter: string
          reference: string
          results: string | null
          sample_drawn: string | null
          sample_method: string | null
          status: string
        }
        Insert: {
          created_at?: string
          entity_id?: string | null
          full_transaction_list?: string | null
          id?: string
          quarter?: string
          reference: string
          results?: string | null
          sample_drawn?: string | null
          sample_method?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          full_transaction_list?: string | null
          id?: string
          quarter?: string
          reference?: string
          results?: string | null
          sample_drawn?: string | null
          sample_method?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "compliance_reviews_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      contract_versions: {
        Row: {
          contract_id: string
          created_at: string
          end_date: string | null
          id: string
          start_date: string | null
          storage_path: string | null
          uploaded_by: string | null
          version: number
        }
        Insert: {
          contract_id: string
          created_at?: string
          end_date?: string | null
          id?: string
          start_date?: string | null
          storage_path?: string | null
          uploaded_by?: string | null
          version: number
        }
        Update: {
          contract_id?: string
          created_at?: string
          end_date?: string | null
          id?: string
          start_date?: string | null
          storage_path?: string | null
          uploaded_by?: string | null
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "contract_versions_contract_id_fkey"
            columns: ["contract_id"]
            isOneToOne: false
            referencedRelation: "employee_contracts"
            referencedColumns: ["id"]
          },
        ]
      }
      corrective_action_tests: {
        Row: {
          corrective_action_id: string
          id: string
          notes: string | null
          test_result: string
          tested_at: string
          tester_id: string
        }
        Insert: {
          corrective_action_id: string
          id?: string
          notes?: string | null
          test_result?: string
          tested_at?: string
          tester_id: string
        }
        Update: {
          corrective_action_id?: string
          id?: string
          notes?: string | null
          test_result?: string
          tested_at?: string
          tester_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "corrective_action_tests_corrective_action_id_fkey"
            columns: ["corrective_action_id"]
            isOneToOne: false
            referencedRelation: "corrective_actions"
            referencedColumns: ["id"]
          },
        ]
      }
      corrective_actions: {
        Row: {
          action: string
          audit_finding_id: string
          created_at: string
          due_date: string | null
          id: string
          owner_id: string | null
          status: string
        }
        Insert: {
          action?: string
          audit_finding_id: string
          created_at?: string
          due_date?: string | null
          id?: string
          owner_id?: string | null
          status?: string
        }
        Update: {
          action?: string
          audit_finding_id?: string
          created_at?: string
          due_date?: string | null
          id?: string
          owner_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "corrective_actions_audit_finding_id_fkey"
            columns: ["audit_finding_id"]
            isOneToOne: false
            referencedRelation: "audit_findings"
            referencedColumns: ["id"]
          },
        ]
      }
      currency_settings: {
        Row: {
          code: string
          decimal_places: number
          id: string
          is_base: boolean
          name: string
        }
        Insert: {
          code: string
          decimal_places?: number
          id?: string
          is_base?: boolean
          name?: string
        }
        Update: {
          code?: string
          decimal_places?: number
          id?: string
          is_base?: boolean
          name?: string
        }
        Relationships: []
      }
      delegations: {
        Row: {
          active: boolean
          created_at: string
          currency: string | null
          delegate_id: string
          delegator_id: string
          end_date: string
          id: string
          max_amount: number | null
          scope: string
          start_date: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          currency?: string | null
          delegate_id: string
          delegator_id: string
          end_date: string
          id?: string
          max_amount?: number | null
          scope?: string
          start_date: string
        }
        Update: {
          active?: boolean
          created_at?: string
          currency?: string | null
          delegate_id?: string
          delegator_id?: string
          end_date?: string
          id?: string
          max_amount?: number | null
          scope?: string
          start_date?: string
        }
        Relationships: []
      }
      departments: {
        Row: {
          active: boolean
          budget_allocated: number
          budget_spent: number
          code: string
          created_at: string
          currency: string
          description: string | null
          email: string | null
          entity_id: string | null
          head_user_id: string | null
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          budget_allocated?: number
          budget_spent?: number
          code: string
          created_at?: string
          currency?: string
          description?: string | null
          email?: string | null
          entity_id?: string | null
          head_user_id?: string | null
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          budget_allocated?: number
          budget_spent?: number
          code?: string
          created_at?: string
          currency?: string
          description?: string | null
          email?: string | null
          entity_id?: string | null
          head_user_id?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "departments_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      disciplinary_appeals: {
        Row: {
          appeal_authority_id: string | null
          appeal_date: string
          appellant_id: string
          case_id: string
          conflict_check_recorded: boolean
          created_at: string
          deadline_date: string
          decision_received_date: string
          grounds: string
          id: string
          outcome: string | null
          status: string
          updated_at: string
        }
        Insert: {
          appeal_authority_id?: string | null
          appeal_date: string
          appellant_id: string
          case_id: string
          conflict_check_recorded?: boolean
          created_at?: string
          deadline_date: string
          decision_received_date: string
          grounds?: string
          id?: string
          outcome?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          appeal_authority_id?: string | null
          appeal_date?: string
          appellant_id?: string
          case_id?: string
          conflict_check_recorded?: boolean
          created_at?: string
          deadline_date?: string
          decision_received_date?: string
          grounds?: string
          id?: string
          outcome?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disciplinary_appeals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "disciplinary_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      disciplinary_cases: {
        Row: {
          allegation_communicated_date: string | null
          appointing_authority_id: string | null
          conflict_check_recorded: boolean
          created_at: string
          decision: string | null
          findings: string | null
          grievance_id: string | null
          id: string
          interim_authority: string | null
          interim_measures: string | null
          investigator_id: string | null
          legal_hold: boolean
          reference: string
          response_due_date: string | null
          status: string
          subject_user_id: string | null
          updated_at: string
        }
        Insert: {
          allegation_communicated_date?: string | null
          appointing_authority_id?: string | null
          conflict_check_recorded?: boolean
          created_at?: string
          decision?: string | null
          findings?: string | null
          grievance_id?: string | null
          id?: string
          interim_authority?: string | null
          interim_measures?: string | null
          investigator_id?: string | null
          legal_hold?: boolean
          reference: string
          response_due_date?: string | null
          status?: string
          subject_user_id?: string | null
          updated_at?: string
        }
        Update: {
          allegation_communicated_date?: string | null
          appointing_authority_id?: string | null
          conflict_check_recorded?: boolean
          created_at?: string
          decision?: string | null
          findings?: string | null
          grievance_id?: string | null
          id?: string
          interim_authority?: string | null
          interim_measures?: string | null
          investigator_id?: string | null
          legal_hold?: boolean
          reference?: string
          response_due_date?: string | null
          status?: string
          subject_user_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "disciplinary_cases_grievance_id_fkey"
            columns: ["grievance_id"]
            isOneToOne: false
            referencedRelation: "grievance_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      disciplinary_evidence: {
        Row: {
          case_id: string
          contradicts_allegation: boolean
          created_at: string
          description: string
          evidence_type: string
          id: string
          storage_path: string | null
          uploaded_by: string | null
        }
        Insert: {
          case_id: string
          contradicts_allegation?: boolean
          created_at?: string
          description: string
          evidence_type?: string
          id?: string
          storage_path?: string | null
          uploaded_by?: string | null
        }
        Update: {
          case_id?: string
          contradicts_allegation?: boolean
          created_at?: string
          description?: string
          evidence_type?: string
          id?: string
          storage_path?: string | null
          uploaded_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "disciplinary_evidence_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "disciplinary_cases"
            referencedColumns: ["id"]
          },
        ]
      }
      document_categories: {
        Row: {
          access_level: string
          description: string | null
          id: string
          name: string
        }
        Insert: {
          access_level?: string
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          access_level?: string
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      donation_records: {
        Row: {
          acknowledgment_storage_path: string | null
          amount: number
          created_at: string
          currency: string
          donation_date: string
          donor_name: string
          entity_id: string | null
          id: string
          recognized_as_income: boolean
          recognized_by: string | null
          reference: string
        }
        Insert: {
          acknowledgment_storage_path?: string | null
          amount?: number
          created_at?: string
          currency?: string
          donation_date: string
          donor_name?: string
          entity_id?: string | null
          id?: string
          recognized_as_income?: boolean
          recognized_by?: string | null
          reference: string
        }
        Update: {
          acknowledgment_storage_path?: string | null
          amount?: number
          created_at?: string
          currency?: string
          donation_date?: string
          donor_name?: string
          entity_id?: string | null
          id?: string
          recognized_as_income?: boolean
          recognized_by?: string | null
          reference?: string
        }
        Relationships: [
          {
            foreignKeyName: "donation_records_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      emis_workflow_records: {
        Row: {
          created_at: string
          created_by_name: string | null
          created_by_staff_id: string | null
          current_assignee_name: string | null
          current_assignee_staff_id: string | null
          id: string
          is_voided: boolean
          payload: Json
          record_type: string
          reference: string
          status: string
          updated_at: string
          void_reason: string | null
          voided_at: string | null
        }
        Insert: {
          created_at?: string
          created_by_name?: string | null
          created_by_staff_id?: string | null
          current_assignee_name?: string | null
          current_assignee_staff_id?: string | null
          id?: string
          is_voided?: boolean
          payload?: Json
          record_type: string
          reference: string
          status?: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
        }
        Update: {
          created_at?: string
          created_by_name?: string | null
          created_by_staff_id?: string | null
          current_assignee_name?: string | null
          current_assignee_staff_id?: string | null
          id?: string
          is_voided?: boolean
          payload?: Json
          record_type?: string
          reference?: string
          status?: string
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
        }
        Relationships: []
      }
      employee_attendance: {
        Row: {
          absence_code: string | null
          check_in: string | null
          check_out: string | null
          created_at: string
          date: string
          id: string
          recorded_by: string | null
          status: string
          user_id: string
        }
        Insert: {
          absence_code?: string | null
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          date: string
          id?: string
          recorded_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          absence_code?: string | null
          check_in?: string | null
          check_out?: string | null
          created_at?: string
          date?: string
          id?: string
          recorded_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      employee_bank_details: {
        Row: {
          account_name: string
          account_number: string
          bank_name: string
          branch: string | null
          created_at: string
          id: string
          swift_code: string | null
          updated_at: string
          user_id: string
          verified: boolean
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          account_name?: string
          account_number?: string
          bank_name?: string
          branch?: string | null
          created_at?: string
          id?: string
          swift_code?: string | null
          updated_at?: string
          user_id: string
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          account_name?: string
          account_number?: string
          bank_name?: string
          branch?: string | null
          created_at?: string
          id?: string
          swift_code?: string | null
          updated_at?: string
          user_id?: string
          verified?: boolean
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      employee_benefits: {
        Row: {
          amount: number
          approver_id: string | null
          benefit_type: string
          created_at: string
          currency: string
          eligibility_verified: boolean
          id: string
          payment_voucher_id: string | null
          reference: string
          status: string
          updated_at: string
          user_id: string
          verified_by: string | null
        }
        Insert: {
          amount?: number
          approver_id?: string | null
          benefit_type: string
          created_at?: string
          currency?: string
          eligibility_verified?: boolean
          id?: string
          payment_voucher_id?: string | null
          reference: string
          status?: string
          updated_at?: string
          user_id: string
          verified_by?: string | null
        }
        Update: {
          amount?: number
          approver_id?: string | null
          benefit_type?: string
          created_at?: string
          currency?: string
          eligibility_verified?: boolean
          id?: string
          payment_voucher_id?: string | null
          reference?: string
          status?: string
          updated_at?: string
          user_id?: string
          verified_by?: string | null
        }
        Relationships: []
      }
      employee_contracts: {
        Row: {
          acknowledged: boolean
          acknowledged_at: string | null
          approved_by: string | null
          contract_type: string
          created_at: string
          end_date: string | null
          id: string
          reference: string
          start_date: string
          status: string
          storage_path: string | null
          template_used: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          acknowledged?: boolean
          acknowledged_at?: string | null
          approved_by?: string | null
          contract_type?: string
          created_at?: string
          end_date?: string | null
          id?: string
          reference: string
          start_date: string
          status?: string
          storage_path?: string | null
          template_used?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          acknowledged?: boolean
          acknowledged_at?: string | null
          approved_by?: string | null
          contract_type?: string
          created_at?: string
          end_date?: string | null
          id?: string
          reference?: string
          start_date?: string
          status?: string
          storage_path?: string | null
          template_used?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      employee_department_assignments: {
        Row: {
          active: boolean
          created_at: string
          department_id: string
          end_date: string | null
          id: string
          is_primary: boolean
          position_title: string
          start_date: string | null
          supervisor_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          department_id: string
          end_date?: string | null
          id?: string
          is_primary?: boolean
          position_title?: string
          start_date?: string | null
          supervisor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          department_id?: string
          end_date?: string | null
          id?: string
          is_primary?: boolean
          position_title?: string
          start_date?: string | null
          supervisor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_department_assignments_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_documents: {
        Row: {
          category: string
          confidential: boolean
          created_at: string
          expiry_date: string | null
          file_size: string
          id: string
          status: string
          storage_path: string | null
          title: string
          upload_date: string
          user_id: string
          version: string
        }
        Insert: {
          category: string
          confidential?: boolean
          created_at?: string
          expiry_date?: string | null
          file_size?: string
          id?: string
          status?: string
          storage_path?: string | null
          title: string
          upload_date?: string
          user_id: string
          version?: string
        }
        Update: {
          category?: string
          confidential?: boolean
          created_at?: string
          expiry_date?: string | null
          file_size?: string
          id?: string
          status?: string
          storage_path?: string | null
          title?: string
          upload_date?: string
          user_id?: string
          version?: string
        }
        Relationships: []
      }
      employee_exits: {
        Row: {
          access_disabled: boolean
          access_disabled_at: string | null
          created_at: string
          effective_date: string
          exit_type: string
          id: string
          reason: string | null
          reference: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          access_disabled?: boolean
          access_disabled_at?: string | null
          created_at?: string
          effective_date: string
          exit_type: string
          id?: string
          reason?: string | null
          reference: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_disabled?: boolean
          access_disabled_at?: string | null
          created_at?: string
          effective_date?: string
          exit_type?: string
          id?: string
          reason?: string | null
          reference?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      employee_handover_records: {
        Row: {
          created_at: string
          exit_id: string | null
          handover_notes: string
          id: string
          receiver_id: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          exit_id?: string | null
          handover_notes?: string
          id?: string
          receiver_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          exit_id?: string | null
          handover_notes?: string
          id?: string
          receiver_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_handover_records_exit_id_fkey"
            columns: ["exit_id"]
            isOneToOne: false
            referencedRelation: "employee_exits"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_incidents: {
        Row: {
          created_at: string
          description: string
          follow_up_actions: string | null
          id: string
          incident_date: string
          incident_type: string
          reference: string
          reporting_user_id: string | null
          severity: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description: string
          follow_up_actions?: string | null
          id?: string
          incident_date: string
          incident_type: string
          reference: string
          reporting_user_id?: string | null
          severity?: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string
          follow_up_actions?: string | null
          id?: string
          incident_date?: string
          incident_type?: string
          reference?: string
          reporting_user_id?: string | null
          severity?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      employee_profiles: {
        Row: {
          address: string | null
          contract_end_date: string | null
          contract_start_date: string | null
          created_at: string
          department_id: string | null
          emergency_contact_name: string | null
          emergency_contact_phone: string | null
          emergency_contact_relationship: string | null
          employee_id: string
          employment_status: string
          id: string
          job_title: string
          leave_balance_annual: number
          leave_balance_compassionate: number
          leave_balance_maternity: number
          leave_balance_sick: number
          phone: string | null
          supervisor_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          address?: string | null
          contract_end_date?: string | null
          contract_start_date?: string | null
          created_at?: string
          department_id?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relationship?: string | null
          employee_id: string
          employment_status?: string
          id?: string
          job_title?: string
          leave_balance_annual?: number
          leave_balance_compassionate?: number
          leave_balance_maternity?: number
          leave_balance_sick?: number
          phone?: string | null
          supervisor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          contract_end_date?: string | null
          contract_start_date?: string | null
          created_at?: string
          department_id?: string | null
          emergency_contact_name?: string | null
          emergency_contact_phone?: string | null
          emergency_contact_relationship?: string | null
          employee_id?: string
          employment_status?: string
          id?: string
          job_title?: string
          leave_balance_annual?: number
          leave_balance_compassionate?: number
          leave_balance_maternity?: number
          leave_balance_sick?: number
          phone?: string | null
          supervisor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "employee_profiles_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      entities: {
        Row: {
          active: boolean
          code: string
          country: string
          created_at: string
          default_currency: string
          id: string
          name: string
          registration_no: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          code: string
          country?: string
          created_at?: string
          default_currency?: string
          id?: string
          name: string
          registration_no?: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          code?: string
          country?: string
          created_at?: string
          default_currency?: string
          id?: string
          name?: string
          registration_no?: string
          updated_at?: string
        }
        Relationships: []
      }
      escalation_history: {
        Row: {
          created_at: string
          escalated_to_id: string | null
          from_level: string | null
          id: string
          reason: string | null
          record_id: string | null
          task_id: string | null
          to_level: string
        }
        Insert: {
          created_at?: string
          escalated_to_id?: string | null
          from_level?: string | null
          id?: string
          reason?: string | null
          record_id?: string | null
          task_id?: string | null
          to_level: string
        }
        Update: {
          created_at?: string
          escalated_to_id?: string | null
          from_level?: string | null
          id?: string
          reason?: string | null
          record_id?: string | null
          task_id?: string | null
          to_level?: string
        }
        Relationships: [
          {
            foreignKeyName: "escalation_history_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "escalation_history_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      escalation_rules: {
        Row: {
          active: boolean
          created_at: string
          escalate_after_hours: number
          escalate_to_role: Database["public"]["Enums"]["app_role"] | null
          form_code: string
          id: string
          reminder_after_hours: number
          stage: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          escalate_after_hours?: number
          escalate_to_role?: Database["public"]["Enums"]["app_role"] | null
          form_code: string
          id?: string
          reminder_after_hours?: number
          stage: string
        }
        Update: {
          active?: boolean
          created_at?: string
          escalate_after_hours?: number
          escalate_to_role?: Database["public"]["Enums"]["app_role"] | null
          form_code?: string
          id?: string
          reminder_after_hours?: number
          stage?: string
        }
        Relationships: []
      }
      exit_clearance_items: {
        Row: {
          completed_at: string | null
          exit_id: string
          id: string
          item: string
          notes: string | null
          owner_id: string | null
          status: string
        }
        Insert: {
          completed_at?: string | null
          exit_id: string
          id?: string
          item: string
          notes?: string | null
          owner_id?: string | null
          status?: string
        }
        Update: {
          completed_at?: string | null
          exit_id?: string
          id?: string
          item?: string
          notes?: string | null
          owner_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "exit_clearance_items_exit_id_fkey"
            columns: ["exit_id"]
            isOneToOne: false
            referencedRelation: "employee_exits"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_claim_items: {
        Row: {
          amount: number
          currency: string
          date: string | null
          description: string
          exception_approved: boolean
          exception_reason: string | null
          expense_claim_id: string
          id: string
          receipt_attached: boolean
        }
        Insert: {
          amount?: number
          currency?: string
          date?: string | null
          description?: string
          exception_approved?: boolean
          exception_reason?: string | null
          expense_claim_id: string
          id?: string
          receipt_attached?: boolean
        }
        Update: {
          amount?: number
          currency?: string
          date?: string | null
          description?: string
          exception_approved?: boolean
          exception_reason?: string | null
          expense_claim_id?: string
          id?: string
          receipt_attached?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "expense_claim_items_expense_claim_id_fkey"
            columns: ["expense_claim_id"]
            isOneToOne: false
            referencedRelation: "expense_claims"
            referencedColumns: ["id"]
          },
        ]
      }
      expense_claims: {
        Row: {
          claimant_id: string
          created_at: string
          currency: string
          department_id: string | null
          entity_id: string | null
          id: string
          purpose: string
          reference: string
          status: string
          total_amount: number
          updated_at: string
        }
        Insert: {
          claimant_id: string
          created_at?: string
          currency?: string
          department_id?: string | null
          entity_id?: string | null
          id?: string
          purpose?: string
          reference: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          claimant_id?: string
          created_at?: string
          currency?: string
          department_id?: string | null
          entity_id?: string | null
          id?: string
          purpose?: string
          reference?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expense_claims_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expense_claims_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_request_items: {
        Row: {
          currency: string
          financial_request_id: string
          id: string
          item: string
          quantity: number
          total: number
          unit_cost: number
        }
        Insert: {
          currency?: string
          financial_request_id: string
          id?: string
          item?: string
          quantity?: number
          total?: number
          unit_cost?: number
        }
        Update: {
          currency?: string
          financial_request_id?: string
          id?: string
          item?: string
          quantity?: number
          total?: number
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_request_items_financial_request_id_fkey"
            columns: ["financial_request_id"]
            isOneToOne: false
            referencedRelation: "financial_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_requests: {
        Row: {
          amount: number
          approved_amount: number | null
          budget_line_id: string | null
          business_record_id: string
          created_at: string
          currency: string
          department_id: string | null
          entity_id: string | null
          grant_id: string | null
          id: string
          payee: string
          project_id: string | null
          purpose: string
          reference: string
          requester_id: string
          required_date: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount?: number
          approved_amount?: number | null
          budget_line_id?: string | null
          business_record_id: string
          created_at?: string
          currency?: string
          department_id?: string | null
          entity_id?: string | null
          grant_id?: string | null
          id?: string
          payee?: string
          project_id?: string | null
          purpose?: string
          reference: string
          requester_id: string
          required_date?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          approved_amount?: number | null
          budget_line_id?: string | null
          business_record_id?: string
          created_at?: string
          currency?: string
          department_id?: string | null
          entity_id?: string | null
          grant_id?: string | null
          id?: string
          payee?: string
          project_id?: string | null
          purpose?: string
          reference?: string
          requester_id?: string
          required_date?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_requests_business_record_id_fkey"
            columns: ["business_record_id"]
            isOneToOne: true
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_requests_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financial_requests_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_schedules: {
        Row: {
          additions: number
          closing_balance: number
          created_at: string
          currency: string
          entity_id: string | null
          id: string
          ledger_balance: number | null
          opening_balance: number
          period: string
          schedule_type: string
          settlements: number
        }
        Insert: {
          additions?: number
          closing_balance?: number
          created_at?: string
          currency?: string
          entity_id?: string | null
          id?: string
          ledger_balance?: number | null
          opening_balance?: number
          period?: string
          schedule_type?: string
          settlements?: number
        }
        Update: {
          additions?: number
          closing_balance?: number
          created_at?: string
          currency?: string
          entity_id?: string | null
          id?: string
          ledger_balance?: number | null
          opening_balance?: number
          period?: string
          schedule_type?: string
          settlements?: number
        }
        Relationships: [
          {
            foreignKeyName: "financial_schedules_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      flexible_work_requests: {
        Row: {
          arrangement_type: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          hr_recorded: boolean
          id: string
          reason: string
          reference: string
          requested_schedule: string
          review_date: string | null
          status: string
          supervisor_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          arrangement_type: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          hr_recorded?: boolean
          id?: string
          reason?: string
          reference: string
          requested_schedule?: string
          review_date?: string | null
          status?: string
          supervisor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          arrangement_type?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          hr_recorded?: boolean
          id?: string
          reason?: string
          reference?: string
          requested_schedule?: string
          review_date?: string | null
          status?: string
          supervisor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      foreign_currency_rates: {
        Row: {
          created_at: string
          currency_pair: string
          entity_id: string | null
          id: string
          rate: number
          rate_date: string
          rate_direction: string
          rate_source: string
        }
        Insert: {
          created_at?: string
          currency_pair: string
          entity_id?: string | null
          id?: string
          rate?: number
          rate_date: string
          rate_direction?: string
          rate_source?: string
        }
        Update: {
          created_at?: string
          currency_pair?: string
          entity_id?: string | null
          id?: string
          rate?: number
          rate_date?: string
          rate_direction?: string
          rate_source?: string
        }
        Relationships: [
          {
            foreignKeyName: "foreign_currency_rates_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      goods_receipts: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          partial: boolean
          purchase_order_id: string | null
          quality_ok: boolean
          quantity_accepted: number
          quantity_received: number
          received_by: string | null
          received_date: string
          reference: string
          status: string
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          partial?: boolean
          purchase_order_id?: string | null
          quality_ok?: boolean
          quantity_accepted?: number
          quantity_received?: number
          received_by?: string | null
          received_date: string
          reference: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          partial?: boolean
          purchase_order_id?: string | null
          quality_ok?: boolean
          quantity_accepted?: number
          quantity_received?: number
          received_by?: string | null
          received_date?: string
          reference?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "goods_receipts_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      grant_budget_lines: {
        Row: {
          budgeted_amount: number
          category: string
          currency: string
          grant_id: string
          id: string
          spent_amount: number
        }
        Insert: {
          budgeted_amount?: number
          category?: string
          currency?: string
          grant_id: string
          id?: string
          spent_amount?: number
        }
        Update: {
          budgeted_amount?: number
          category?: string
          currency?: string
          grant_id?: string
          id?: string
          spent_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "grant_budget_lines_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
        ]
      }
      grant_closeouts: {
        Row: {
          approved_by: string | null
          assets: string | null
          created_at: string
          donor_accepted: boolean
          final_expenses: number
          grant_id: string
          id: string
          obligations: string | null
          reconciliation_completed: boolean
          refunds: number
          status: string
        }
        Insert: {
          approved_by?: string | null
          assets?: string | null
          created_at?: string
          donor_accepted?: boolean
          final_expenses?: number
          grant_id: string
          id?: string
          obligations?: string | null
          reconciliation_completed?: boolean
          refunds?: number
          status?: string
        }
        Update: {
          approved_by?: string | null
          assets?: string | null
          created_at?: string
          donor_accepted?: boolean
          final_expenses?: number
          grant_id?: string
          id?: string
          obligations?: string | null
          reconciliation_completed?: boolean
          refunds?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "grant_closeouts_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
        ]
      }
      grant_disbursements: {
        Row: {
          agreement_signed: boolean
          amount: number
          budget_approved: boolean
          created_at: string
          currency: string
          due_diligence_done: boolean
          grant_id: string
          id: string
          partner_id: string | null
          payment_verified: boolean
          reference: string
          released_at: string | null
          released_by: string | null
          status: string
          tranche_number: number
        }
        Insert: {
          agreement_signed?: boolean
          amount?: number
          budget_approved?: boolean
          created_at?: string
          currency?: string
          due_diligence_done?: boolean
          grant_id: string
          id?: string
          partner_id?: string | null
          payment_verified?: boolean
          reference: string
          released_at?: string | null
          released_by?: string | null
          status?: string
          tranche_number?: number
        }
        Update: {
          agreement_signed?: boolean
          amount?: number
          budget_approved?: boolean
          created_at?: string
          currency?: string
          due_diligence_done?: boolean
          grant_id?: string
          id?: string
          partner_id?: string | null
          payment_verified?: boolean
          reference?: string
          released_at?: string | null
          released_by?: string | null
          status?: string
          tranche_number?: number
        }
        Relationships: [
          {
            foreignKeyName: "grant_disbursements_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
        ]
      }
      grant_reconciliations: {
        Row: {
          additions: number
          bridge_notes: string | null
          closing: number
          created_at: string
          currency: string
          deductions: number
          grant_id: string
          id: string
          opening: number
          period_month: number
          period_year: number
          view_type: string
        }
        Insert: {
          additions?: number
          bridge_notes?: string | null
          closing?: number
          created_at?: string
          currency?: string
          deductions?: number
          grant_id: string
          id?: string
          opening?: number
          period_month: number
          period_year: number
          view_type?: string
        }
        Update: {
          additions?: number
          bridge_notes?: string | null
          closing?: number
          created_at?: string
          currency?: string
          deductions?: number
          grant_id?: string
          id?: string
          opening?: number
          period_month?: number
          period_year?: number
          view_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "grant_reconciliations_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
        ]
      }
      grant_restrictions: {
        Row: {
          donor_approval_required: boolean
          grant_id: string
          id: string
          restriction: string
        }
        Insert: {
          donor_approval_required?: boolean
          grant_id: string
          id?: string
          restriction?: string
        }
        Update: {
          donor_approval_required?: boolean
          grant_id?: string
          id?: string
          restriction?: string
        }
        Relationships: [
          {
            foreignKeyName: "grant_restrictions_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
        ]
      }
      grants: {
        Row: {
          agreement_storage_path: string | null
          asset_ownership: string | null
          award_period_end: string | null
          award_period_start: string | null
          budget_flexibility: string | null
          code: string
          cost_allocation_rules: string | null
          created_at: string
          currency: string
          donor: string
          eligible_categories: string
          entity_id: string | null
          id: string
          procurement_rules: string | null
          refund_terms: string | null
          reporting_schedule: string | null
          status: string
          updated_at: string
        }
        Insert: {
          agreement_storage_path?: string | null
          asset_ownership?: string | null
          award_period_end?: string | null
          award_period_start?: string | null
          budget_flexibility?: string | null
          code: string
          cost_allocation_rules?: string | null
          created_at?: string
          currency?: string
          donor?: string
          eligible_categories?: string
          entity_id?: string | null
          id?: string
          procurement_rules?: string | null
          refund_terms?: string | null
          reporting_schedule?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          agreement_storage_path?: string | null
          asset_ownership?: string | null
          award_period_end?: string | null
          award_period_start?: string | null
          budget_flexibility?: string | null
          code?: string
          cost_allocation_rules?: string | null
          created_at?: string
          currency?: string
          donor?: string
          eligible_categories?: string
          entity_id?: string | null
          id?: string
          procurement_rules?: string | null
          refund_terms?: string | null
          reporting_schedule?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "grants_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      grievance_cases: {
        Row: {
          alternative_route_used: boolean
          category: string
          conflict_of_interest: boolean
          created_at: string
          id: string
          implicated_person: string | null
          incident_date: string | null
          legal_hold: boolean
          reference: string
          reporting_user_id: string | null
          status: string
          summary: string
          updated_at: string
        }
        Insert: {
          alternative_route_used?: boolean
          category: string
          conflict_of_interest?: boolean
          created_at?: string
          id?: string
          implicated_person?: string | null
          incident_date?: string | null
          legal_hold?: boolean
          reference: string
          reporting_user_id?: string | null
          status?: string
          summary: string
          updated_at?: string
        }
        Update: {
          alternative_route_used?: boolean
          category?: string
          conflict_of_interest?: boolean
          created_at?: string
          id?: string
          implicated_person?: string | null
          incident_date?: string | null
          legal_hold?: boolean
          reference?: string
          reporting_user_id?: string | null
          status?: string
          summary?: string
          updated_at?: string
        }
        Relationships: []
      }
      inkind_donations: {
        Row: {
          created_at: string
          currency: string
          evidence_storage_path: string | null
          id: string
          item: string
          reference: string
          reviewed_by: string | null
          status: string
          valuation_amount: number
          valuation_basis: string
        }
        Insert: {
          created_at?: string
          currency?: string
          evidence_storage_path?: string | null
          id?: string
          item?: string
          reference: string
          reviewed_by?: string | null
          status?: string
          valuation_amount?: number
          valuation_basis?: string
        }
        Update: {
          created_at?: string
          currency?: string
          evidence_storage_path?: string | null
          id?: string
          item?: string
          reference?: string
          reviewed_by?: string | null
          status?: string
          valuation_amount?: number
          valuation_basis?: string
        }
        Relationships: []
      }
      inter_entity_transfers: {
        Row: {
          counterparty_confirmed: boolean
          created_at: string
          difference: number
          difference_cause: string | null
          difference_due_date: string | null
          difference_owner_id: string | null
          fees: number
          from_entity_id: string | null
          id: string
          rate: number
          received_amount: number
          received_currency: string
          received_date: string | null
          reference: string
          sent_amount: number
          sent_currency: string
          sent_date: string | null
          status: string
          to_entity_id: string | null
          transfer_id: string | null
        }
        Insert: {
          counterparty_confirmed?: boolean
          created_at?: string
          difference?: number
          difference_cause?: string | null
          difference_due_date?: string | null
          difference_owner_id?: string | null
          fees?: number
          from_entity_id?: string | null
          id?: string
          rate?: number
          received_amount?: number
          received_currency?: string
          received_date?: string | null
          reference: string
          sent_amount?: number
          sent_currency?: string
          sent_date?: string | null
          status?: string
          to_entity_id?: string | null
          transfer_id?: string | null
        }
        Update: {
          counterparty_confirmed?: boolean
          created_at?: string
          difference?: number
          difference_cause?: string | null
          difference_due_date?: string | null
          difference_owner_id?: string | null
          fees?: number
          from_entity_id?: string | null
          id?: string
          rate?: number
          received_amount?: number
          received_currency?: string
          received_date?: string | null
          reference?: string
          sent_amount?: number
          sent_currency?: string
          sent_date?: string | null
          status?: string
          to_entity_id?: string | null
          transfer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inter_entity_transfers_from_entity_id_fkey"
            columns: ["from_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inter_entity_transfers_to_entity_id_fkey"
            columns: ["to_entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      invoice_matches: {
        Row: {
          created_at: string
          id: string
          invoice_id: string
          matched: boolean
          matched_at: string | null
          matched_by: string | null
          mismatch_owner_id: string | null
          mismatch_reason: string | null
          price_match: boolean
          quantity_match: boolean
          tax_match: boolean
        }
        Insert: {
          created_at?: string
          id?: string
          invoice_id: string
          matched?: boolean
          matched_at?: string | null
          matched_by?: string | null
          mismatch_owner_id?: string | null
          mismatch_reason?: string | null
          price_match?: boolean
          quantity_match?: boolean
          tax_match?: boolean
        }
        Update: {
          created_at?: string
          id?: string
          invoice_id?: string
          matched?: boolean
          matched_at?: string | null
          matched_by?: string | null
          mismatch_owner_id?: string | null
          mismatch_reason?: string | null
          price_match?: boolean
          quantity_match?: boolean
          tax_match?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "invoice_matches_invoice_id_fkey"
            columns: ["invoice_id"]
            isOneToOne: false
            referencedRelation: "supplier_invoices"
            referencedColumns: ["id"]
          },
        ]
      }
      irregularity_reports: {
        Row: {
          category: string
          confidential: boolean
          created_at: string
          id: string
          implicated_person: string | null
          reference: string
          reporter_id: string | null
          routed_to: string | null
          status: string
          summary: string
        }
        Insert: {
          category?: string
          confidential?: boolean
          created_at?: string
          id?: string
          implicated_person?: string | null
          reference: string
          reporter_id?: string | null
          routed_to?: string | null
          status?: string
          summary?: string
        }
        Update: {
          category?: string
          confidential?: boolean
          created_at?: string
          id?: string
          implicated_person?: string | null
          reference?: string
          reporter_id?: string | null
          routed_to?: string | null
          status?: string
          summary?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          approved_by: string | null
          created_at: string
          currency: string
          entity_id: string | null
          grant_id: string | null
          id: string
          period: string
          posted_at: string | null
          posted_by: string | null
          prepared_by: string | null
          purpose: string
          reference: string
          status: string
          unusual_flag: string | null
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          created_at?: string
          currency?: string
          entity_id?: string | null
          grant_id?: string | null
          id?: string
          period?: string
          posted_at?: string | null
          posted_by?: string | null
          prepared_by?: string | null
          purpose?: string
          reference: string
          status?: string
          unusual_flag?: string | null
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          currency?: string
          entity_id?: string | null
          grant_id?: string | null
          id?: string
          period?: string
          posted_at?: string | null
          posted_by?: string | null
          prepared_by?: string | null
          purpose?: string
          reference?: string
          status?: string
          unusual_flag?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_entries_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      journal_lines: {
        Row: {
          account_code: string
          credit: number
          debit: number
          description: string | null
          id: string
          journal_entry_id: string
        }
        Insert: {
          account_code?: string
          credit?: number
          debit?: number
          description?: string | null
          id?: string
          journal_entry_id: string
        }
        Update: {
          account_code?: string
          credit?: number
          debit?: number
          description?: string | null
          id?: string
          journal_entry_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journal_lines_journal_entry_id_fkey"
            columns: ["journal_entry_id"]
            isOneToOne: false
            referencedRelation: "journal_entries"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_approval_steps: {
        Row: {
          action: string
          action_date: string
          actor_id: string | null
          comments: string
          id: string
          leave_request_id: string
          stage: string
        }
        Insert: {
          action: string
          action_date?: string
          actor_id?: string | null
          comments?: string
          id?: string
          leave_request_id: string
          stage: string
        }
        Update: {
          action?: string
          action_date?: string
          actor_id?: string | null
          comments?: string
          id?: string
          leave_request_id?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_approval_steps_leave_request_id_fkey"
            columns: ["leave_request_id"]
            isOneToOne: false
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_balances: {
        Row: {
          accrued: number
          adjustments: number
          closing_balance: number
          created_at: string
          id: string
          leave_type_id: string
          opening_balance: number
          taken: number
          updated_at: string
          user_id: string
          year: number
        }
        Insert: {
          accrued?: number
          adjustments?: number
          closing_balance?: number
          created_at?: string
          id?: string
          leave_type_id: string
          opening_balance?: number
          taken?: number
          updated_at?: string
          user_id: string
          year: number
        }
        Update: {
          accrued?: number
          adjustments?: number
          closing_balance?: number
          created_at?: string
          id?: string
          leave_type_id?: string
          opening_balance?: number
          taken?: number
          updated_at?: string
          user_id?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "leave_balances_leave_type_id_fkey"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_cover_assignments: {
        Row: {
          accepted: boolean
          accepted_at: string | null
          cover_user_id: string
          created_at: string
          id: string
          leave_request_id: string
        }
        Insert: {
          accepted?: boolean
          accepted_at?: string | null
          cover_user_id: string
          created_at?: string
          id?: string
          leave_request_id: string
        }
        Update: {
          accepted?: boolean
          accepted_at?: string | null
          cover_user_id?: string
          created_at?: string
          id?: string
          leave_request_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_cover_assignments_leave_request_id_fkey"
            columns: ["leave_request_id"]
            isOneToOne: false
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_register: {
        Row: {
          balance_after: number | null
          corrected: boolean
          correction_reason: string | null
          created_at: string
          days: number
          end_date: string
          id: string
          leave_request_id: string
          leave_type: string
          start_date: string
          user_id: string
        }
        Insert: {
          balance_after?: number | null
          corrected?: boolean
          correction_reason?: string | null
          created_at?: string
          days: number
          end_date: string
          id?: string
          leave_request_id: string
          leave_type: string
          start_date: string
          user_id: string
        }
        Update: {
          balance_after?: number | null
          corrected?: boolean
          correction_reason?: string | null
          created_at?: string
          days?: number
          end_date?: string
          id?: string
          leave_request_id?: string
          leave_type?: string
          start_date?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_register_leave_request_id_fkey"
            columns: ["leave_request_id"]
            isOneToOne: true
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          covering_colleague: string
          created_at: string
          days_requested: number
          department_id: string | null
          end_date: string
          handover_notes: string
          id: string
          leave_type: string
          medical_doc_attached: boolean
          reason: string
          reference: string
          resumption_date: string
          start_date: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          covering_colleague?: string
          created_at?: string
          days_requested: number
          department_id?: string | null
          end_date: string
          handover_notes?: string
          id?: string
          leave_type: string
          medical_doc_attached?: boolean
          reason?: string
          reference: string
          resumption_date: string
          start_date: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          covering_colleague?: string
          created_at?: string
          days_requested?: number
          department_id?: string | null
          end_date?: string
          handover_notes?: string
          id?: string
          leave_type?: string
          medical_doc_attached?: boolean
          reason?: string
          reference?: string
          resumption_date?: string
          start_date?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "leave_requests_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_settings: {
        Row: {
          counting_basis: string
          id: string
          leave_type: string
          requires_document: boolean
          yearly_entitlement: number
        }
        Insert: {
          counting_basis?: string
          id?: string
          leave_type: string
          requires_document?: boolean
          yearly_entitlement?: number
        }
        Update: {
          counting_basis?: string
          id?: string
          leave_type?: string
          requires_document?: boolean
          yearly_entitlement?: number
        }
        Relationships: []
      }
      leave_types: {
        Row: {
          active: boolean
          code: string
          created_at: string
          id: string
          is_paid: boolean
          name: string
        }
        Insert: {
          active?: boolean
          code: string
          created_at?: string
          id?: string
          is_paid?: boolean
          name: string
        }
        Update: {
          active?: boolean
          code?: string
          created_at?: string
          id?: string
          is_paid?: boolean
          name?: string
        }
        Relationships: []
      }
      login_audit: {
        Row: {
          created_at: string
          email: string
          event: string
          id: string
          ip_address: string | null
          success: boolean
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email?: string
          event: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          event?: string
          id?: string
          ip_address?: string | null
          success?: boolean
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      microgrant_records: {
        Row: {
          amount: number
          created_at: string
          currency: string
          grant_id: string | null
          id: string
          recipient: string
          reference: string
          status: string
          verification_notes: string | null
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          grant_id?: string | null
          id?: string
          recipient?: string
          reference: string
          status?: string
          verification_notes?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          grant_id?: string | null
          id?: string
          recipient?: string
          reference?: string
          status?: string
          verification_notes?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "microgrant_records_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
        ]
      }
      monthly_close_checklists: {
        Row: {
          created_at: string
          due_date: string | null
          entity_id: string
          evidence_storage_path: string | null
          id: string
          item: string
          owner_id: string | null
          period_month: number
          period_year: number
          reviewer_id: string | null
          status: string
        }
        Insert: {
          created_at?: string
          due_date?: string | null
          entity_id: string
          evidence_storage_path?: string | null
          id?: string
          item: string
          owner_id?: string | null
          period_month: number
          period_year: number
          reviewer_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          entity_id?: string
          evidence_storage_path?: string | null
          id?: string
          item?: string
          owner_id?: string | null
          period_month?: number
          period_year?: number
          reviewer_id?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "monthly_close_checklists_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_delivery_logs: {
        Row: {
          channel: string
          created_at: string
          delivered_at: string | null
          failure_reason: string | null
          id: string
          notification_id: string | null
          recipient: string
          sent_at: string | null
          status: string
          subject: string | null
        }
        Insert: {
          channel?: string
          created_at?: string
          delivered_at?: string | null
          failure_reason?: string | null
          id?: string
          notification_id?: string | null
          recipient?: string
          sent_at?: string | null
          status?: string
          subject?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          delivered_at?: string | null
          failure_reason?: string | null
          id?: string
          notification_id?: string | null
          recipient?: string
          sent_at?: string | null
          status?: string
          subject?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notification_delivery_logs_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_settings: {
        Row: {
          category: string
          email_enabled: boolean
          escalation_hours: number
          id: string
          in_app_enabled: boolean
          reminder_hours: number
        }
        Insert: {
          category: string
          email_enabled?: boolean
          escalation_hours?: number
          id?: string
          in_app_enabled?: boolean
          reminder_hours?: number
        }
        Update: {
          category?: string
          email_enabled?: boolean
          escalation_hours?: number
          id?: string
          in_app_enabled?: boolean
          reminder_hours?: number
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          description: string
          id: string
          module: string
          read: boolean
          related_ref: string
          title: string
          urgency: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          module?: string
          read?: boolean
          related_ref?: string
          title: string
          urgency?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          module?: string
          read?: boolean
          related_ref?: string
          title?: string
          urgency?: string
          user_id?: string | null
        }
        Relationships: []
      }
      overtime_records: {
        Row: {
          authorized: boolean
          authorized_by: string | null
          compensatory_time_earned: number
          created_at: string
          date: string
          hours: number
          id: string
          notified_supervisor: boolean
          reason: string
          reference: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          authorized?: boolean
          authorized_by?: string | null
          compensatory_time_earned?: number
          created_at?: string
          date: string
          hours?: number
          id?: string
          notified_supervisor?: boolean
          reason?: string
          reference: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          authorized?: boolean
          authorized_by?: string | null
          compensatory_time_earned?: number
          created_at?: string
          date?: string
          hours?: number
          id?: string
          notified_supervisor?: boolean
          reason?: string
          reference?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      partner_monitoring_records: {
        Row: {
          checklist: string
          finding_sent_to_audit: boolean
          findings: string | null
          grant_id: string | null
          id: string
          partner_id: string | null
          reference: string
          review_type: string
          reviewed_at: string
          reviewed_by: string | null
        }
        Insert: {
          checklist?: string
          finding_sent_to_audit?: boolean
          findings?: string | null
          grant_id?: string | null
          id?: string
          partner_id?: string | null
          reference: string
          review_type?: string
          reviewed_at?: string
          reviewed_by?: string | null
        }
        Update: {
          checklist?: string
          finding_sent_to_audit?: boolean
          findings?: string | null
          grant_id?: string | null
          id?: string
          partner_id?: string | null
          reference?: string
          review_type?: string
          reviewed_at?: string
          reviewed_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_monitoring_records_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_monitoring_records_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_report_items: {
        Row: {
          amount: number
          currency: string
          description: string
          id: string
          partner_report_id: string
          receipt_storage_path: string | null
        }
        Insert: {
          amount?: number
          currency?: string
          description?: string
          id?: string
          partner_report_id: string
          receipt_storage_path?: string | null
        }
        Update: {
          amount?: number
          currency?: string
          description?: string
          id?: string
          partner_report_id?: string
          receipt_storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "partner_report_items_partner_report_id_fkey"
            columns: ["partner_report_id"]
            isOneToOne: false
            referencedRelation: "partner_reports"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_reports: {
        Row: {
          accepted_cost: number
          created_at: string
          currency: string
          grant_id: string
          id: string
          partner_id: string | null
          period: string
          reference: string
          reported_cost: number
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
        }
        Insert: {
          accepted_cost?: number
          created_at?: string
          currency?: string
          grant_id: string
          id?: string
          partner_id?: string | null
          period?: string
          reference: string
          reported_cost?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Update: {
          accepted_cost?: number
          created_at?: string
          currency?: string
          grant_id?: string
          id?: string
          partner_id?: string | null
          period?: string
          reference?: string
          reported_cost?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_reports_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_reports_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partner_users: {
        Row: {
          created_at: string
          grant_id: string | null
          id: string
          partner_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          grant_id?: string | null
          id?: string
          partner_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          grant_id?: string | null
          id?: string
          partner_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "partner_users_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "partner_users_partner_id_fkey"
            columns: ["partner_id"]
            isOneToOne: false
            referencedRelation: "partners"
            referencedColumns: ["id"]
          },
        ]
      }
      partners: {
        Row: {
          contact_person: string | null
          created_at: string
          email: string | null
          entity_id: string | null
          id: string
          name: string
          phone: string | null
          status: string
        }
        Insert: {
          contact_person?: string | null
          created_at?: string
          email?: string | null
          entity_id?: string | null
          id?: string
          name: string
          phone?: string | null
          status?: string
        }
        Update: {
          contact_person?: string | null
          created_at?: string
          email?: string | null
          entity_id?: string | null
          id?: string
          name?: string
          phone?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "partners_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_evidence: {
        Row: {
          evidence_type: string
          id: string
          storage_path: string
          uploaded_at: string
          uploaded_by: string | null
          voucher_id: string
        }
        Insert: {
          evidence_type?: string
          id?: string
          storage_path: string
          uploaded_at?: string
          uploaded_by?: string | null
          voucher_id: string
        }
        Update: {
          evidence_type?: string
          id?: string
          storage_path?: string
          uploaded_at?: string
          uploaded_by?: string | null
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_evidence_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "payment_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_transactions: {
        Row: {
          amount: number
          confirmed_at: string | null
          currency: string
          failed_at: string | null
          id: string
          notes: string | null
          reversed_at: string | null
          status: string
          transaction_date: string
          voucher_id: string
        }
        Insert: {
          amount?: number
          confirmed_at?: string | null
          currency?: string
          failed_at?: string | null
          id?: string
          notes?: string | null
          reversed_at?: string | null
          status?: string
          transaction_date: string
          voucher_id: string
        }
        Update: {
          amount?: number
          confirmed_at?: string | null
          currency?: string
          failed_at?: string | null
          id?: string
          notes?: string | null
          reversed_at?: string | null
          status?: string
          transaction_date?: string
          voucher_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_transactions_voucher_id_fkey"
            columns: ["voucher_id"]
            isOneToOne: false
            referencedRelation: "payment_vouchers"
            referencedColumns: ["id"]
          },
        ]
      }
      payment_vouchers: {
        Row: {
          account_code: string | null
          amount: number
          bank_or_mobile_ref: string | null
          created_at: string
          currency: string
          entity_id: string | null
          grant_id: string | null
          id: string
          payee: string
          payment_reference: string | null
          prepared_by: string | null
          reference: string
          released_at: string | null
          released_by: string | null
          source_cash_advance_id: string | null
          source_expense_claim_id: string | null
          source_financial_request_id: string | null
          status: string
          tax_treatment: string | null
          updated_at: string
        }
        Insert: {
          account_code?: string | null
          amount?: number
          bank_or_mobile_ref?: string | null
          created_at?: string
          currency?: string
          entity_id?: string | null
          grant_id?: string | null
          id?: string
          payee?: string
          payment_reference?: string | null
          prepared_by?: string | null
          reference: string
          released_at?: string | null
          released_by?: string | null
          source_cash_advance_id?: string | null
          source_expense_claim_id?: string | null
          source_financial_request_id?: string | null
          status?: string
          tax_treatment?: string | null
          updated_at?: string
        }
        Update: {
          account_code?: string | null
          amount?: number
          bank_or_mobile_ref?: string | null
          created_at?: string
          currency?: string
          entity_id?: string | null
          grant_id?: string | null
          id?: string
          payee?: string
          payment_reference?: string | null
          prepared_by?: string | null
          reference?: string
          released_at?: string | null
          released_by?: string | null
          source_cash_advance_id?: string | null
          source_expense_claim_id?: string | null
          source_financial_request_id?: string | null
          status?: string
          tax_treatment?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_vouchers_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_vouchers_source_cash_advance_id_fkey"
            columns: ["source_cash_advance_id"]
            isOneToOne: false
            referencedRelation: "cash_advances"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_vouchers_source_expense_claim_id_fkey"
            columns: ["source_expense_claim_id"]
            isOneToOne: false
            referencedRelation: "expense_claims"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_vouchers_source_financial_request_id_fkey"
            columns: ["source_financial_request_id"]
            isOneToOne: false
            referencedRelation: "financial_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_items: {
        Row: {
          acting_allowance: number
          adjustments: Json | null
          bank_verified: boolean
          benefit_payment: number
          bonus: number
          deductions: number
          gross: number
          id: string
          net: number
          overtime: number
          payroll_run_id: string
          user_id: string
        }
        Insert: {
          acting_allowance?: number
          adjustments?: Json | null
          bank_verified?: boolean
          benefit_payment?: number
          bonus?: number
          deductions?: number
          gross?: number
          id?: string
          net?: number
          overtime?: number
          payroll_run_id: string
          user_id: string
        }
        Update: {
          acting_allowance?: number
          adjustments?: Json | null
          bank_verified?: boolean
          benefit_payment?: number
          bonus?: number
          deductions?: number
          gross?: number
          id?: string
          net?: number
          overtime?: number
          payroll_run_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_items_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_periods: {
        Row: {
          created_at: string
          end_date: string
          entity_id: string | null
          id: string
          locked: boolean
          locked_at: string | null
          locked_by: string | null
          period_month: number
          period_year: number
          start_date: string
          status: string
        }
        Insert: {
          created_at?: string
          end_date: string
          entity_id?: string | null
          id?: string
          locked?: boolean
          locked_at?: string | null
          locked_by?: string | null
          period_month: number
          period_year: number
          start_date: string
          status?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          entity_id?: string | null
          id?: string
          locked?: boolean
          locked_at?: string | null
          locked_by?: string | null
          period_month?: number
          period_year?: number
          start_date?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_periods_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          approved_by: string | null
          checklist: Json
          created_at: string
          currency: string
          id: string
          period_id: string
          prepared_by: string
          reference: string
          released_by: string | null
          reviewed_by: string | null
          status: string
          total_deductions: number
          total_gross: number
          total_net: number
          updated_at: string
        }
        Insert: {
          approved_by?: string | null
          checklist?: Json
          created_at?: string
          currency?: string
          id?: string
          period_id: string
          prepared_by: string
          reference: string
          released_by?: string | null
          reviewed_by?: string | null
          status?: string
          total_deductions?: number
          total_gross?: number
          total_net?: number
          updated_at?: string
        }
        Update: {
          approved_by?: string | null
          checklist?: Json
          created_at?: string
          currency?: string
          id?: string
          period_id?: string
          prepared_by?: string
          reference?: string
          released_by?: string | null
          reviewed_by?: string | null
          status?: string
          total_deductions?: number
          total_gross?: number
          total_net?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_runs_period_id_fkey"
            columns: ["period_id"]
            isOneToOne: false
            referencedRelation: "payroll_periods"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_settings: {
        Row: {
          id: string
          key: string
          value: Json
        }
        Insert: {
          id?: string
          key: string
          value?: Json
        }
        Update: {
          id?: string
          key?: string
          value?: Json
        }
        Relationships: []
      }
      payslips: {
        Row: {
          currency: string
          deductions: number
          gross: number
          id: string
          net: number
          payroll_item_id: string
          period: string
          published_at: string
          storage_path: string | null
          user_id: string
        }
        Insert: {
          currency?: string
          deductions?: number
          gross?: number
          id?: string
          net?: number
          payroll_item_id: string
          period: string
          published_at?: string
          storage_path?: string | null
          user_id: string
        }
        Update: {
          currency?: string
          deductions?: number
          gross?: number
          id?: string
          net?: number
          payroll_item_id?: string
          period?: string
          published_at?: string
          storage_path?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payslips_payroll_item_id_fkey"
            columns: ["payroll_item_id"]
            isOneToOne: true
            referencedRelation: "payroll_items"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_improvement_plans: {
        Row: {
          created_at: string
          end_date: string | null
          id: string
          milestones: Json
          outcome: string | null
          reference: string
          review_id: string | null
          start_date: string
          status: string
          supervisor_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          end_date?: string | null
          id?: string
          milestones?: Json
          outcome?: string | null
          reference: string
          review_id?: string | null
          start_date: string
          status?: string
          supervisor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          end_date?: string | null
          id?: string
          milestones?: Json
          outcome?: string | null
          reference?: string
          review_id?: string | null
          start_date?: string
          status?: string
          supervisor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_improvement_plans_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "performance_reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_reviews: {
        Row: {
          coaching_notes: string | null
          created_at: string
          cycle: string
          employee_section: string | null
          id: string
          next_manager_id: string | null
          next_manager_signed: boolean
          rating: string | null
          reference: string
          review_date: string
          status: string
          supervisor_id: string | null
          supervisor_section: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          coaching_notes?: string | null
          created_at?: string
          cycle: string
          employee_section?: string | null
          id?: string
          next_manager_id?: string | null
          next_manager_signed?: boolean
          rating?: string | null
          reference: string
          review_date: string
          status?: string
          supervisor_id?: string | null
          supervisor_section?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          coaching_notes?: string | null
          created_at?: string
          cycle?: string
          employee_section?: string | null
          id?: string
          next_manager_id?: string | null
          next_manager_signed?: boolean
          rating?: string | null
          reference?: string
          review_date?: string
          status?: string
          supervisor_id?: string | null
          supervisor_section?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      policies: {
        Row: {
          acknowledgement_required: boolean
          approval_date: string | null
          approval_reference: string
          approved_by: string
          category: string
          created_at: string
          document_owner: string
          effective_date: string | null
          file_size: string
          id: string
          is_proposed: boolean
          reference: string
          review_date: string | null
          status: string
          storage_path: string | null
          summary: string
          title: string
          updated_at: string
          version: string
        }
        Insert: {
          acknowledgement_required?: boolean
          approval_date?: string | null
          approval_reference?: string
          approved_by?: string
          category: string
          created_at?: string
          document_owner?: string
          effective_date?: string | null
          file_size?: string
          id?: string
          is_proposed?: boolean
          reference: string
          review_date?: string | null
          status?: string
          storage_path?: string | null
          summary?: string
          title: string
          updated_at?: string
          version: string
        }
        Update: {
          acknowledgement_required?: boolean
          approval_date?: string | null
          approval_reference?: string
          approved_by?: string
          category?: string
          created_at?: string
          document_owner?: string
          effective_date?: string | null
          file_size?: string
          id?: string
          is_proposed?: boolean
          reference?: string
          review_date?: string | null
          status?: string
          storage_path?: string | null
          summary?: string
          title?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      policy_acknowledgements: {
        Row: {
          acknowledged_at: string
          id: string
          policy_id: string
          user_id: string
        }
        Insert: {
          acknowledged_at?: string
          id?: string
          policy_id: string
          user_id: string
        }
        Update: {
          acknowledged_at?: string
          id?: string
          policy_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "policy_acknowledgements_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
        ]
      }
      policy_versions: {
        Row: {
          id: string
          policy_id: string
          previous_version: string | null
          published_at: string
          published_by: string | null
          storage_path: string | null
          version: string
        }
        Insert: {
          id?: string
          policy_id: string
          previous_version?: string | null
          published_at?: string
          published_by?: string | null
          storage_path?: string | null
          version: string
        }
        Update: {
          id?: string
          policy_id?: string
          previous_version?: string | null
          published_at?: string
          published_by?: string | null
          storage_path?: string | null
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "policy_versions_policy_id_fkey"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "policies"
            referencedColumns: ["id"]
          },
        ]
      }
      positions: {
        Row: {
          active: boolean
          created_at: string
          department_id: string | null
          id: string
          reports_to_position_id: string | null
          title: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          department_id?: string | null
          id?: string
          reports_to_position_id?: string | null
          title: string
        }
        Update: {
          active?: boolean
          created_at?: string
          department_id?: string | null
          id?: string
          reports_to_position_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "positions_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "positions_reports_to_position_id_fkey"
            columns: ["reports_to_position_id"]
            isOneToOne: false
            referencedRelation: "positions"
            referencedColumns: ["id"]
          },
        ]
      }
      probation_reviews: {
        Row: {
          created_at: string
          hr_confirmed: boolean
          hr_confirmed_by: string | null
          id: string
          notes: string | null
          outcome: string
          reference: string
          review_date: string
          supervisor_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          hr_confirmed?: boolean
          hr_confirmed_by?: string | null
          id?: string
          notes?: string | null
          outcome?: string
          reference: string
          review_date: string
          supervisor_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          hr_confirmed?: boolean
          hr_confirmed_by?: string | null
          id?: string
          notes?: string | null
          outcome?: string
          reference?: string
          review_date?: string
          supervisor_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      procurement_conflict_declarations: {
        Row: {
          declared_at: string
          declarer_id: string
          details: string | null
          has_conflict: boolean
          id: string
          requisition_id: string
        }
        Insert: {
          declared_at?: string
          declarer_id: string
          details?: string | null
          has_conflict?: boolean
          id?: string
          requisition_id: string
        }
        Update: {
          declared_at?: string
          declarer_id?: string
          details?: string | null
          has_conflict?: boolean
          id?: string
          requisition_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "procurement_conflict_declarations_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "purchase_requisitions"
            referencedColumns: ["id"]
          },
        ]
      }
      procurement_thresholds: {
        Row: {
          amount_from: number
          amount_to: number
          id: string
          method: string
          quotes_required: number
        }
        Insert: {
          amount_from?: number
          amount_to?: number
          id?: string
          method: string
          quotes_required?: number
        }
        Update: {
          amount_from?: number
          amount_to?: number
          id?: string
          method?: string
          quotes_required?: number
        }
        Relationships: []
      }
      profile_change_requests: {
        Row: {
          field_name: string
          id: string
          new_value: string
          old_value: string
          reason: string
          review_notes: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          submitted_at: string
          user_id: string
        }
        Insert: {
          field_name: string
          id?: string
          new_value?: string
          old_value?: string
          reason?: string
          review_notes?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          user_id: string
        }
        Update: {
          field_name?: string
          id?: string
          new_value?: string
          old_value?: string
          reason?: string
          review_notes?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          submitted_at?: string
          user_id?: string
        }
        Relationships: []
      }
      project_timesheets: {
        Row: {
          allocated_cost: number
          created_at: string
          currency: string
          date: string
          description: string | null
          employee_id: string
          grant_id: string | null
          hours: number
          id: string
          project_id: string | null
          warning: string | null
        }
        Insert: {
          allocated_cost?: number
          created_at?: string
          currency?: string
          date: string
          description?: string | null
          employee_id: string
          grant_id?: string | null
          hours?: number
          id?: string
          project_id?: string | null
          warning?: string | null
        }
        Update: {
          allocated_cost?: number
          created_at?: string
          currency?: string
          date?: string
          description?: string | null
          employee_id?: string
          grant_id?: string | null
          hours?: number
          id?: string
          project_id?: string | null
          warning?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "project_timesheets_grant_id_fkey"
            columns: ["grant_id"]
            isOneToOne: false
            referencedRelation: "grants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "project_timesheets_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "projects"
            referencedColumns: ["id"]
          },
        ]
      }
      projects: {
        Row: {
          budget: number
          code: string
          created_at: string
          currency: string
          donor: string | null
          end_date: string | null
          entity_id: string | null
          grant_id: string | null
          id: string
          owner_id: string | null
          spent: number
          start_date: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          budget?: number
          code: string
          created_at?: string
          currency?: string
          donor?: string | null
          end_date?: string | null
          entity_id?: string | null
          grant_id?: string | null
          id?: string
          owner_id?: string | null
          spent?: number
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          budget?: number
          code?: string
          created_at?: string
          currency?: string
          donor?: string | null
          end_date?: string | null
          entity_id?: string | null
          grant_id?: string | null
          id?: string
          owner_id?: string | null
          spent?: number
          start_date?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          currency: string
          entity_id: string | null
          id: string
          reference: string
          requisition_id: string | null
          status: string
          supplier_id: string | null
          total_amount: number
          updated_at: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          currency?: string
          entity_id?: string | null
          id?: string
          reference: string
          requisition_id?: string | null
          status?: string
          supplier_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          currency?: string
          entity_id?: string | null
          id?: string
          reference?: string
          requisition_id?: string | null
          status?: string
          supplier_id?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "purchase_requisitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_requisitions: {
        Row: {
          budget_line_id: string | null
          created_at: string
          currency: string
          department_id: string | null
          entity_id: string | null
          estimated_total: number
          id: string
          procurement_method: string
          reference: string
          requester_id: string
          specification: string
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          budget_line_id?: string | null
          created_at?: string
          currency?: string
          department_id?: string | null
          entity_id?: string | null
          estimated_total?: number
          id?: string
          procurement_method?: string
          reference: string
          requester_id: string
          specification?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Update: {
          budget_line_id?: string | null
          created_at?: string
          currency?: string
          department_id?: string | null
          entity_id?: string | null
          estimated_total?: number
          id?: string
          procurement_method?: string
          reference?: string
          requester_id?: string
          specification?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_requisitions_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_requisitions_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      quotation_evaluations: {
        Row: {
          evaluated_at: string
          evaluated_by: string | null
          id: string
          justification: string | null
          not_lowest_compliant: boolean
          requisition_id: string
          scores: string
          scoring_criteria: string
          selected_supplier_id: string | null
        }
        Insert: {
          evaluated_at?: string
          evaluated_by?: string | null
          id?: string
          justification?: string | null
          not_lowest_compliant?: boolean
          requisition_id: string
          scores?: string
          scoring_criteria?: string
          selected_supplier_id?: string | null
        }
        Update: {
          evaluated_at?: string
          evaluated_by?: string | null
          id?: string
          justification?: string | null
          not_lowest_compliant?: boolean
          requisition_id?: string
          scores?: string
          scoring_criteria?: string
          selected_supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "quotation_evaluations_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "purchase_requisitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "quotation_evaluations_selected_supplier_id_fkey"
            columns: ["selected_supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      record_assignments: {
        Row: {
          assigned_at: string
          assignee_id: string
          completed_at: string | null
          id: string
          record_id: string
          stage: string
        }
        Insert: {
          assigned_at?: string
          assignee_id: string
          completed_at?: string | null
          id?: string
          record_id: string
          stage: string
        }
        Update: {
          assigned_at?: string
          assignee_id?: string
          completed_at?: string | null
          id?: string
          record_id?: string
          stage?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_assignments_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_attachments: {
        Row: {
          category: string
          content_type: string
          created_at: string
          file_size: number
          filename: string
          id: string
          record_id: string
          required_checklist_item: string | null
          storage_path: string
          uploaded_by: string
        }
        Insert: {
          category?: string
          content_type?: string
          created_at?: string
          file_size?: number
          filename: string
          id?: string
          record_id: string
          required_checklist_item?: string | null
          storage_path: string
          uploaded_by: string
        }
        Update: {
          category?: string
          content_type?: string
          created_at?: string
          file_size?: number
          filename?: string
          id?: string
          record_id?: string
          required_checklist_item?: string | null
          storage_path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_attachments_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_comments: {
        Row: {
          author_id: string
          comment: string
          created_at: string
          id: string
          internal: boolean
          record_id: string
        }
        Insert: {
          author_id: string
          comment: string
          created_at?: string
          id?: string
          internal?: boolean
          record_id: string
        }
        Update: {
          author_id?: string
          comment?: string
          created_at?: string
          id?: string
          internal?: boolean
          record_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_comments_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_decisions: {
        Row: {
          authority_rule_id: string | null
          comments: string | null
          decided_at: string
          decider_id: string
          decision: string
          delegation_id: string | null
          id: string
          record_id: string
        }
        Insert: {
          authority_rule_id?: string | null
          comments?: string | null
          decided_at?: string
          decider_id: string
          decision: string
          delegation_id?: string | null
          id?: string
          record_id: string
        }
        Update: {
          authority_rule_id?: string | null
          comments?: string | null
          decided_at?: string
          decider_id?: string
          decision?: string
          delegation_id?: string | null
          id?: string
          record_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_decisions_authority_rule_id_fkey"
            columns: ["authority_rule_id"]
            isOneToOne: false
            referencedRelation: "approval_authority_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "record_decisions_delegation_id_fkey"
            columns: ["delegation_id"]
            isOneToOne: false
            referencedRelation: "delegations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "record_decisions_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_exceptions: {
        Row: {
          approved_by: string | null
          created_at: string
          created_by: string
          exception_type: string
          id: string
          reason: string
          record_id: string
          status: string
        }
        Insert: {
          approved_by?: string | null
          created_at?: string
          created_by: string
          exception_type: string
          id?: string
          reason: string
          record_id: string
          status?: string
        }
        Update: {
          approved_by?: string | null
          created_at?: string
          created_by?: string
          exception_type?: string
          id?: string
          reason?: string
          record_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_exceptions_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_reference_sequences: {
        Row: {
          entity_code: string
          form_code: string
          id: string
          last_sequence: number
          year: number
        }
        Insert: {
          entity_code: string
          form_code: string
          id?: string
          last_sequence?: number
          year: number
        }
        Update: {
          entity_code?: string
          form_code?: string
          id?: string
          last_sequence?: number
          year?: number
        }
        Relationships: []
      }
      record_reviews: {
        Row: {
          comments: string | null
          id: string
          outcome: string
          record_id: string
          reviewed_at: string
          reviewer_id: string
        }
        Insert: {
          comments?: string | null
          id?: string
          outcome: string
          record_id: string
          reviewed_at?: string
          reviewer_id: string
        }
        Update: {
          comments?: string | null
          id?: string
          outcome?: string
          record_id?: string
          reviewed_at?: string
          reviewer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_reviews_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_signoffs: {
        Row: {
          id: string
          record_id: string
          signed_at: string
          signer_id: string
          signer_name: string
          signer_role: Database["public"]["Enums"]["app_role"] | null
          signoff_role: string
        }
        Insert: {
          id?: string
          record_id: string
          signed_at?: string
          signer_id: string
          signer_name: string
          signer_role?: Database["public"]["Enums"]["app_role"] | null
          signoff_role: string
        }
        Update: {
          id?: string
          record_id?: string
          signed_at?: string
          signer_id?: string
          signer_name?: string
          signer_role?: Database["public"]["Enums"]["app_role"] | null
          signoff_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_signoffs_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_status_history: {
        Row: {
          actor_id: string | null
          created_at: string
          from_status: string | null
          id: string
          reason: string | null
          record_id: string
          to_status: string
        }
        Insert: {
          actor_id?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          reason?: string | null
          record_id: string
          to_status: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          reason?: string | null
          record_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "record_status_history_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      record_versions: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          payload: Json
          reason: string | null
          record_id: string
          version: number
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          payload: Json
          reason?: string | null
          record_id: string
          version: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          payload?: Json
          reason?: string | null
          record_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "record_versions_record_id_fkey"
            columns: ["record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      related_party_declarations: {
        Row: {
          declared_at: string
          declarer_id: string
          id: string
          notes: string | null
          related_party: string
          relationship: string
        }
        Insert: {
          declared_at?: string
          declarer_id: string
          id?: string
          notes?: string | null
          related_party?: string
          relationship?: string
        }
        Update: {
          declared_at?: string
          declarer_id?: string
          id?: string
          notes?: string | null
          related_party?: string
          relationship?: string
        }
        Relationships: []
      }
      reporting_lines: {
        Row: {
          active: boolean
          created_at: string
          department_id: string | null
          end_date: string | null
          id: string
          start_date: string
          supervisor_id: string
          user_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          department_id?: string | null
          end_date?: string | null
          id?: string
          start_date?: string
          supervisor_id: string
          user_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          department_id?: string | null
          end_date?: string | null
          id?: string
          start_date?: string
          supervisor_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reporting_lines_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      retention_rules: {
        Row: {
          id: string
          notes: string | null
          record_class: string
          retention_years: number
        }
        Insert: {
          id?: string
          notes?: string | null
          record_class: string
          retention_years?: number
        }
        Update: {
          id?: string
          notes?: string | null
          record_class?: string
          retention_years?: number
        }
        Relationships: []
      }
      retention_settings: {
        Row: {
          id: string
          record_class: string
          retention_years: number
        }
        Insert: {
          id?: string
          record_class: string
          retention_years?: number
        }
        Update: {
          id?: string
          record_class?: string
          retention_years?: number
        }
        Relationships: []
      }
      single_source_justifications: {
        Row: {
          amount: number
          approved_by: string | null
          created_at: string
          currency: string
          id: string
          justification: string
          reference: string
          requisition_id: string | null
          status: string
          supplier_id: string | null
        }
        Insert: {
          amount?: number
          approved_by?: string | null
          created_at?: string
          currency?: string
          id?: string
          justification?: string
          reference: string
          requisition_id?: string | null
          status?: string
          supplier_id?: string | null
        }
        Update: {
          amount?: number
          approved_by?: string | null
          created_at?: string
          currency?: string
          id?: string
          justification?: string
          reference?: string
          requisition_id?: string | null
          status?: string
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "single_source_justifications_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "purchase_requisitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "single_source_justifications_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      statutory_filings: {
        Row: {
          accepted: boolean
          created_at: string
          evidence_storage_path: string | null
          filed_date: string | null
          id: string
          period: string
          statutory_obligation_id: string
        }
        Insert: {
          accepted?: boolean
          created_at?: string
          evidence_storage_path?: string | null
          filed_date?: string | null
          id?: string
          period?: string
          statutory_obligation_id: string
        }
        Update: {
          accepted?: boolean
          created_at?: string
          evidence_storage_path?: string | null
          filed_date?: string | null
          id?: string
          period?: string
          statutory_obligation_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "statutory_filings_statutory_obligation_id_fkey"
            columns: ["statutory_obligation_id"]
            isOneToOne: false
            referencedRelation: "statutory_obligations"
            referencedColumns: ["id"]
          },
        ]
      }
      statutory_obligations: {
        Row: {
          created_at: string
          deadline: string | null
          effective_period: string | null
          entity_id: string | null
          evidence_storage_path: string | null
          id: string
          obligation: string
          owner_id: string | null
          rate_or_basis: string | null
          reference: string
          source: string | null
          status: string
          verified_by_adviser: boolean
        }
        Insert: {
          created_at?: string
          deadline?: string | null
          effective_period?: string | null
          entity_id?: string | null
          evidence_storage_path?: string | null
          id?: string
          obligation?: string
          owner_id?: string | null
          rate_or_basis?: string | null
          reference: string
          source?: string | null
          status?: string
          verified_by_adviser?: boolean
        }
        Update: {
          created_at?: string
          deadline?: string | null
          effective_period?: string | null
          entity_id?: string | null
          evidence_storage_path?: string | null
          id?: string
          obligation?: string
          owner_id?: string | null
          rate_or_basis?: string | null
          reference?: string
          source?: string | null
          status?: string
          verified_by_adviser?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "statutory_obligations_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_bank_accounts: {
        Row: {
          account_name: string
          account_number_encrypted: string
          account_number_masked: string
          bank_name: string
          created_at: string
          currency: string
          id: string
          matches_other_supplier: boolean
          matches_staff_account: boolean
          supplier_id: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          account_name?: string
          account_number_encrypted?: string
          account_number_masked?: string
          bank_name?: string
          created_at?: string
          currency?: string
          id?: string
          matches_other_supplier?: boolean
          matches_staff_account?: boolean
          supplier_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          account_name?: string
          account_number_encrypted?: string
          account_number_masked?: string
          bank_name?: string
          created_at?: string
          currency?: string
          id?: string
          matches_other_supplier?: boolean
          matches_staff_account?: boolean
          supplier_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_bank_accounts_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_invoices: {
        Row: {
          amount: number
          created_at: string
          currency: string
          goods_receipt_id: string | null
          id: string
          invoice_date: string | null
          invoice_number: string
          purchase_order_id: string | null
          reference: string
          status: string
          supplier_id: string | null
          tax_amount: number
        }
        Insert: {
          amount?: number
          created_at?: string
          currency?: string
          goods_receipt_id?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string
          purchase_order_id?: string | null
          reference: string
          status?: string
          supplier_id?: string | null
          tax_amount?: number
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          goods_receipt_id?: string | null
          id?: string
          invoice_date?: string | null
          invoice_number?: string
          purchase_order_id?: string | null
          reference?: string
          status?: string
          supplier_id?: string | null
          tax_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "supplier_invoices_goods_receipt_id_fkey"
            columns: ["goods_receipt_id"]
            isOneToOne: false
            referencedRelation: "goods_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_invoices_purchase_order_id_fkey"
            columns: ["purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_invoices_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      supplier_quotations: {
        Row: {
          amount: number
          compliant: boolean
          currency: string
          id: string
          requisition_id: string
          storage_path: string | null
          submitted_at: string
          supplier_id: string | null
        }
        Insert: {
          amount?: number
          compliant?: boolean
          currency?: string
          id?: string
          requisition_id: string
          storage_path?: string | null
          submitted_at?: string
          supplier_id?: string | null
        }
        Update: {
          amount?: number
          compliant?: boolean
          currency?: string
          id?: string
          requisition_id?: string
          storage_path?: string | null
          submitted_at?: string
          supplier_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "supplier_quotations_requisition_id_fkey"
            columns: ["requisition_id"]
            isOneToOne: false
            referencedRelation: "purchase_requisitions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "supplier_quotations_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          created_by: string | null
          email: string | null
          entity_id: string | null
          id: string
          name: string
          phone: string | null
          status: string
          tax_id: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          entity_id?: string | null
          id?: string
          name: string
          phone?: string | null
          status?: string
          tax_id?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          created_by?: string | null
          email?: string | null
          entity_id?: string | null
          id?: string
          name?: string
          phone?: string | null
          status?: string
          tax_id?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "suppliers_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      system_audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          new_value: Json | null
          previous_value: Json | null
          reason: string | null
          record_ref: string | null
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_value?: Json | null
          previous_value?: Json | null
          reason?: string | null
          record_ref?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_value?: Json | null
          previous_value?: Json | null
          reason?: string | null
          record_ref?: string | null
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      task_assignments: {
        Row: {
          assigned_at: string
          assignee_id: string
          completed_at: string | null
          id: string
          task_id: string
        }
        Insert: {
          assigned_at?: string
          assignee_id: string
          completed_at?: string | null
          id?: string
          task_id: string
        }
        Update: {
          assigned_at?: string
          assignee_id?: string
          completed_at?: string | null
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_assignments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      task_comments: {
        Row: {
          author_id: string
          comment: string
          created_at: string
          id: string
          task_id: string
        }
        Insert: {
          author_id: string
          comment: string
          created_at?: string
          id?: string
          task_id: string
        }
        Update: {
          author_id?: string
          comment?: string
          created_at?: string
          id?: string
          task_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_comments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          due_date: string | null
          id: string
          module: string
          priority: string
          reference: string
          related_record_id: string | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          module: string
          priority?: string
          reference?: string
          related_record_id?: string | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          due_date?: string | null
          id?: string
          module?: string
          priority?: string
          reference?: string
          related_record_id?: string | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_related_record_id_fkey"
            columns: ["related_record_id"]
            isOneToOne: false
            referencedRelation: "business_records"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          active: boolean
          created_at: string
          department_id: string
          id: string
          lead_user_id: string | null
          name: string
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          department_id: string
          id?: string
          lead_user_id?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          department_id?: string
          id?: string
          lead_user_id?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      trial_balances: {
        Row: {
          account_code: string
          created_at: string
          credit: number
          debit: number
          entity_id: string
          id: string
          locked: boolean
          locked_at: string | null
          period_year: number
          statement_line: string
          version: string
        }
        Insert: {
          account_code?: string
          created_at?: string
          credit?: number
          debit?: number
          entity_id: string
          id?: string
          locked?: boolean
          locked_at?: string | null
          period_year: number
          statement_line?: string
          version?: string
        }
        Update: {
          account_code?: string
          created_at?: string
          credit?: number
          debit?: number
          entity_id?: string
          id?: string
          locked?: boolean
          locked_at?: string | null
          period_year?: number
          statement_line?: string
          version?: string
        }
        Relationships: [
          {
            foreignKeyName: "trial_balances_entity_id_fkey"
            columns: ["entity_id"]
            isOneToOne: false
            referencedRelation: "entities"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      workflow_definitions: {
        Row: {
          active: boolean
          created_at: string
          form_code: string
          form_name: string
          id: string
          module: string
          stages: Json
          updated_at: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          form_code: string
          form_name: string
          id?: string
          module: string
          stages?: Json
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          form_code?: string
          form_name?: string
          id?: string
          module?: string
          stages?: Json
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      next_record_reference: {
        Args: { p_entity: string; p_form: string; p_year: number }
        Returns: string
      }
    }
    Enums: {
      app_role:
        | "system_admin"
        | "executive_director"
        | "hr_admin"
        | "admin_finance"
        | "staff_finance"
        | "management_finance"
        | "supervisor"
        | "employee"
        | "auditor"
        | "platform_admin"
        | "board"
        | "lead_admin"
        | "line_manager"
        | "independent_reviewer"
        | "grant_owner"
        | "procurement_officer"
        | "asset_custodian"
        | "compliance_officer"
        | "partner"
        | "personal_assistant"
        | "coo"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: [
        "system_admin",
        "executive_director",
        "hr_admin",
        "admin_finance",
        "staff_finance",
        "management_finance",
        "supervisor",
        "employee",
        "auditor",
        "platform_admin",
        "board",
        "lead_admin",
        "line_manager",
        "independent_reviewer",
        "grant_owner",
        "procurement_officer",
        "asset_custodian",
        "compliance_officer",
        "partner",
        "personal_assistant",
        "coo",
      ],
    },
  },
} as const
