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
      emis_access_grants: {
        Row: {
          created_at: string
          expires_at: string | null
          grant_id: string
          granted_by: string | null
          permission: string
          scope_id: string
          scope_type: string
          staff_id: string
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          grant_id?: string
          granted_by?: string | null
          permission: string
          scope_id?: string
          scope_type: string
          staff_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          grant_id?: string
          granted_by?: string | null
          permission?: string
          scope_id?: string
          scope_type?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_access_grants_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_application_history: {
        Row: {
          actor_staff_id: string | null
          after_record: Json | null
          application_id: string
          before_record: Json | null
          created_at: string
          history_id: string
        }
        Insert: {
          actor_staff_id?: string | null
          after_record?: Json | null
          application_id: string
          before_record?: Json | null
          created_at?: string
          history_id?: string
        }
        Update: {
          actor_staff_id?: string | null
          after_record?: Json | null
          application_id?: string
          before_record?: Json | null
          created_at?: string
          history_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_application_history_actor_staff_id_fkey"
            columns: ["actor_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_application_history_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "emis_applications"
            referencedColumns: ["application_id"]
          },
        ]
      }
      emis_application_shares: {
        Row: {
          access_level: string
          application_id: string
          created_at: string
          staff_id: string
        }
        Insert: {
          access_level: string
          application_id: string
          created_at?: string
          staff_id: string
        }
        Update: {
          access_level?: string
          application_id?: string
          created_at?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_application_shares_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "emis_applications"
            referencedColumns: ["application_id"]
          },
          {
            foreignKeyName: "emis_application_shares_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_applications: {
        Row: {
          applicant_name: string
          application_id: string
          application_summary: string
          client_request_id: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          created_by_staff_id: string
          review_note: string | null
          status: string
          updated_at: string
          version: number
        }
        Insert: {
          applicant_name: string
          application_id?: string
          application_summary?: string
          client_request_id: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by_staff_id: string
          review_note?: string | null
          status?: string
          updated_at?: string
          version?: number
        }
        Update: {
          applicant_name?: string
          application_id?: string
          application_summary?: string
          client_request_id?: string
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by_staff_id?: string
          review_note?: string | null
          status?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "emis_applications_created_by_staff_id_fkey"
            columns: ["created_by_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_enrollment_decisions: {
        Row: {
          application_id: string
          created_at: string
          decided_by_staff_id: string
          decision: string
          decision_id: string
          idempotency_key: string
          reason: string
        }
        Insert: {
          application_id: string
          created_at?: string
          decided_by_staff_id: string
          decision: string
          decision_id?: string
          idempotency_key: string
          reason: string
        }
        Update: {
          application_id?: string
          created_at?: string
          decided_by_staff_id?: string
          decision?: string
          decision_id?: string
          idempotency_key?: string
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_enrollment_decisions_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "emis_applications"
            referencedColumns: ["application_id"]
          },
          {
            foreignKeyName: "emis_enrollment_decisions_decided_by_staff_id_fkey"
            columns: ["decided_by_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_financial_requests: {
        Row: {
          amount: number
          client_request_id: string
          created_at: string
          currency: string
          linked_work_id: string | null
          payment_status: string
          purpose: string
          request_id: string
          requester_staff_id: string
          status: string
          updated_at: string
          version: number
        }
        Insert: {
          amount: number
          client_request_id: string
          created_at?: string
          currency: string
          linked_work_id?: string | null
          payment_status?: string
          purpose: string
          request_id?: string
          requester_staff_id: string
          status?: string
          updated_at?: string
          version?: number
        }
        Update: {
          amount?: number
          client_request_id?: string
          created_at?: string
          currency?: string
          linked_work_id?: string | null
          payment_status?: string
          purpose?: string
          request_id?: string
          requester_staff_id?: string
          status?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "emis_financial_requests_linked_work_id_fkey"
            columns: ["linked_work_id"]
            isOneToOne: false
            referencedRelation: "emis_work_items"
            referencedColumns: ["work_id"]
          },
          {
            foreignKeyName: "emis_financial_requests_requester_staff_id_fkey"
            columns: ["requester_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_financial_reviews: {
        Row: {
          action: string
          created_at: string
          external_evidence_ref: string | null
          idempotency_key: string
          reason: string
          request_id: string
          review_id: string
          reviewer_staff_id: string
        }
        Insert: {
          action: string
          created_at?: string
          external_evidence_ref?: string | null
          idempotency_key: string
          reason: string
          request_id: string
          review_id?: string
          reviewer_staff_id: string
        }
        Update: {
          action?: string
          created_at?: string
          external_evidence_ref?: string | null
          idempotency_key?: string
          reason?: string
          request_id?: string
          review_id?: string
          reviewer_staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_financial_reviews_request_id_fkey"
            columns: ["request_id"]
            isOneToOne: false
            referencedRelation: "emis_financial_requests"
            referencedColumns: ["request_id"]
          },
          {
            foreignKeyName: "emis_financial_reviews_reviewer_staff_id_fkey"
            columns: ["reviewer_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_learner_cases: {
        Row: {
          assigned_to_staff_id: string | null
          case_id: string
          category: string
          concern: string
          created_at: string
          created_by_staff_id: string
          follow_up_at: string | null
          learner_id: string
          status: string
          updated_at: string
          version: number
        }
        Insert: {
          assigned_to_staff_id?: string | null
          case_id?: string
          category: string
          concern: string
          created_at?: string
          created_by_staff_id: string
          follow_up_at?: string | null
          learner_id: string
          status?: string
          updated_at?: string
          version?: number
        }
        Update: {
          assigned_to_staff_id?: string | null
          case_id?: string
          category?: string
          concern?: string
          created_at?: string
          created_by_staff_id?: string
          follow_up_at?: string | null
          learner_id?: string
          status?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "emis_learner_cases_assigned_to_staff_id_fkey"
            columns: ["assigned_to_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_learner_cases_created_by_staff_id_fkey"
            columns: ["created_by_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_learner_cases_learner_id_fkey"
            columns: ["learner_id"]
            isOneToOne: false
            referencedRelation: "emis_learners"
            referencedColumns: ["learner_id"]
          },
        ]
      }
      emis_learner_interactions: {
        Row: {
          case_id: string
          contact_summary: string
          created_at: string
          follow_up_at: string | null
          interaction_id: string
          outcome: string
          recorded_by_staff_id: string
        }
        Insert: {
          case_id: string
          contact_summary: string
          created_at?: string
          follow_up_at?: string | null
          interaction_id?: string
          outcome?: string
          recorded_by_staff_id: string
        }
        Update: {
          case_id?: string
          contact_summary?: string
          created_at?: string
          follow_up_at?: string | null
          interaction_id?: string
          outcome?: string
          recorded_by_staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_learner_interactions_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "emis_learner_cases"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "emis_learner_interactions_recorded_by_staff_id_fkey"
            columns: ["recorded_by_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_learners: {
        Row: {
          application_id: string
          display_name: string
          enrolled_at: string
          learner_id: string
          status: string
        }
        Insert: {
          application_id: string
          display_name: string
          enrolled_at?: string
          learner_id?: string
          status?: string
        }
        Update: {
          application_id?: string
          display_name?: string
          enrolled_at?: string
          learner_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_learners_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: true
            referencedRelation: "emis_applications"
            referencedColumns: ["application_id"]
          },
        ]
      }
      emis_notifications: {
        Row: {
          created_at: string
          message: string
          notification_id: string
          notification_type: string
          read_at: string | null
          recipient_staff_id: string
          work_id: string | null
        }
        Insert: {
          created_at?: string
          message: string
          notification_id?: string
          notification_type: string
          read_at?: string | null
          recipient_staff_id: string
          work_id?: string | null
        }
        Update: {
          created_at?: string
          message?: string
          notification_id?: string
          notification_type?: string
          read_at?: string | null
          recipient_staff_id?: string
          work_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "emis_notifications_recipient_staff_id_fkey"
            columns: ["recipient_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_notifications_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "emis_work_items"
            referencedColumns: ["work_id"]
          },
        ]
      }
      emis_staff: {
        Row: {
          created_at: string
          dashboard_key: string
          dashboard_name: string
          department_code: string
          department_name: string
          email: string | null
          full_name: string
          phone: string | null
          position: string
          region: string | null
          staff_id: string
        }
        Insert: {
          created_at?: string
          dashboard_key: string
          dashboard_name: string
          department_code: string
          department_name: string
          email?: string | null
          full_name: string
          phone?: string | null
          position: string
          region?: string | null
          staff_id: string
        }
        Update: {
          created_at?: string
          dashboard_key?: string
          dashboard_name?: string
          department_code?: string
          department_name?: string
          email?: string | null
          full_name?: string
          phone?: string | null
          position?: string
          region?: string | null
          staff_id?: string
        }
        Relationships: []
      }
      emis_staff_auth_bindings: {
        Row: {
          auth_user_id: string
          bound_at: string
          bound_by: string | null
          is_active: boolean
          staff_id: string
        }
        Insert: {
          auth_user_id: string
          bound_at?: string
          bound_by?: string | null
          is_active?: boolean
          staff_id: string
        }
        Update: {
          auth_user_id?: string
          bound_at?: string
          bound_by?: string | null
          is_active?: boolean
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_staff_auth_bindings_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: true
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_staff_role_assignments: {
        Row: {
          assigned_at: string
          assignment_id: string
          role_code: string
          role_label: string
          scope_id: string
          scope_type: string
          staff_id: string
        }
        Insert: {
          assigned_at?: string
          assignment_id?: string
          role_code: string
          role_label: string
          scope_id?: string
          scope_type: string
          staff_id: string
        }
        Update: {
          assigned_at?: string
          assignment_id?: string
          role_code?: string
          role_label?: string
          scope_id?: string
          scope_type?: string
          staff_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_staff_role_assignments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_technical_referrals: {
        Row: {
          assigned_to_staff_id: string | null
          case_id: string
          created_at: string
          created_by_staff_id: string
          description: string
          referral_id: string
          result: string | null
          status: string
          title: string
          updated_at: string
          version: number
        }
        Insert: {
          assigned_to_staff_id?: string | null
          case_id: string
          created_at?: string
          created_by_staff_id: string
          description: string
          referral_id?: string
          result?: string | null
          status?: string
          title: string
          updated_at?: string
          version?: number
        }
        Update: {
          assigned_to_staff_id?: string | null
          case_id?: string
          created_at?: string
          created_by_staff_id?: string
          description?: string
          referral_id?: string
          result?: string | null
          status?: string
          title?: string
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "emis_technical_referrals_assigned_to_staff_id_fkey"
            columns: ["assigned_to_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_technical_referrals_case_id_fkey"
            columns: ["case_id"]
            isOneToOne: false
            referencedRelation: "emis_learner_cases"
            referencedColumns: ["case_id"]
          },
          {
            foreignKeyName: "emis_technical_referrals_created_by_staff_id_fkey"
            columns: ["created_by_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
      emis_work_comments: {
        Row: {
          author_staff_id: string
          comment_id: string
          comment_text: string
          created_at: string
          work_id: string
        }
        Insert: {
          author_staff_id: string
          comment_id?: string
          comment_text: string
          created_at?: string
          work_id: string
        }
        Update: {
          author_staff_id?: string
          comment_id?: string
          comment_text?: string
          created_at?: string
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_work_comments_author_staff_id_fkey"
            columns: ["author_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_work_comments_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "emis_work_items"
            referencedColumns: ["work_id"]
          },
        ]
      }
      emis_work_history: {
        Row: {
          actor_staff_id: string | null
          after_record: Json | null
          before_record: Json | null
          created_at: string
          event_type: string
          history_id: string
          work_id: string
        }
        Insert: {
          actor_staff_id?: string | null
          after_record?: Json | null
          before_record?: Json | null
          created_at?: string
          event_type: string
          history_id?: string
          work_id: string
        }
        Update: {
          actor_staff_id?: string | null
          after_record?: Json | null
          before_record?: Json | null
          created_at?: string
          event_type?: string
          history_id?: string
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_work_history_actor_staff_id_fkey"
            columns: ["actor_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_work_history_work_id_fkey"
            columns: ["work_id"]
            isOneToOne: false
            referencedRelation: "emis_work_items"
            referencedColumns: ["work_id"]
          },
        ]
      }
      emis_work_items: {
        Row: {
          assigned_to_staff_id: string | null
          blocker_reason: string | null
          category: string
          client_request_id: string
          created_at: string
          created_by_staff_id: string
          department_code: string
          description: string
          due_at: string | null
          evidence_summary: string | null
          owner_staff_id: string
          region: string | null
          related_id: string | null
          related_type: string | null
          review_reason: string | null
          status: string
          title: string
          updated_at: string
          version: number
          work_id: string
        }
        Insert: {
          assigned_to_staff_id?: string | null
          blocker_reason?: string | null
          category: string
          client_request_id: string
          created_at?: string
          created_by_staff_id: string
          department_code: string
          description?: string
          due_at?: string | null
          evidence_summary?: string | null
          owner_staff_id: string
          region?: string | null
          related_id?: string | null
          related_type?: string | null
          review_reason?: string | null
          status?: string
          title: string
          updated_at?: string
          version?: number
          work_id?: string
        }
        Update: {
          assigned_to_staff_id?: string | null
          blocker_reason?: string | null
          category?: string
          client_request_id?: string
          created_at?: string
          created_by_staff_id?: string
          department_code?: string
          description?: string
          due_at?: string | null
          evidence_summary?: string | null
          owner_staff_id?: string
          region?: string | null
          related_id?: string | null
          related_type?: string | null
          review_reason?: string | null
          status?: string
          title?: string
          updated_at?: string
          version?: number
          work_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emis_work_items_assigned_to_staff_id_fkey"
            columns: ["assigned_to_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_work_items_created_by_staff_id_fkey"
            columns: ["created_by_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
          {
            foreignKeyName: "emis_work_items_owner_staff_id_fkey"
            columns: ["owner_staff_id"]
            isOneToOne: false
            referencedRelation: "emis_staff"
            referencedColumns: ["staff_id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      emis_can_create_work: {
        Args: { p_category: string; p_department: string; p_region: string }
        Returns: boolean
      }
      emis_can_edit_work: {
        Args: {
          p_assignee: string
          p_category: string
          p_creator: string
          p_department: string
          p_owner: string
          p_region: string
        }
        Returns: boolean
      }
      emis_can_edit_work_id: { Args: { p_work_id: string }; Returns: boolean }
      emis_can_read_work: {
        Args: {
          p_assignee: string
          p_category: string
          p_creator: string
          p_department: string
          p_owner: string
          p_region: string
        }
        Returns: boolean
      }
      emis_can_read_work_id: { Args: { p_work_id: string }; Returns: boolean }
      emis_current_dashboard_key: { Args: never; Returns: string }
      emis_current_staff_id: { Args: never; Returns: string }
      emis_has_permission: {
        Args: {
          p_category?: string
          p_department?: string
          p_permission: string
          p_region?: string
        }
        Returns: boolean
      }
      emis_mark_notification_read: {
        Args: { p_notification_id: string }
        Returns: boolean
      }
      emis_record_enrollment_decision: {
        Args: {
          p_application_id: string
          p_decision: string
          p_idempotency_key: string
          p_reason: string
        }
        Returns: {
          created: boolean
          decision_id: string
          learner_id: string
        }[]
      }
      emis_record_financial_action: {
        Args: {
          p_action: string
          p_expected_version: number
          p_external_evidence_ref?: string
          p_idempotency_key: string
          p_reason: string
          p_request_id: string
        }
        Returns: Json
      }
      emis_update_application: {
        Args: {
          p_application_id: string
          p_expected_version: number
          p_note: string
          p_status: string
        }
        Returns: {
          applicant_name: string
          application_id: string
          application_summary: string
          client_request_id: string
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          created_by_staff_id: string
          review_note: string | null
          status: string
          updated_at: string
          version: number
        }
        SetofOptions: {
          from: "*"
          to: "emis_applications"
          isOneToOne: true
          isSetofReturn: false
        }
      }
    }
    Enums: {
      [_ in never]: never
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
    Enums: {},
  },
} as const
