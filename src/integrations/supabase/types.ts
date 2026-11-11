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
      departments: {
        Row: {
          active: boolean
          budget_allocated: number
          budget_spent: number
          code: string
          created_at: string
          currency: string
          description: string | null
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
          head_user_id?: string | null
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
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
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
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
      ],
    },
  },
} as const
