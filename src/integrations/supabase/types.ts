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
