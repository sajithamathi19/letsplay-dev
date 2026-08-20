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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      admin_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["admin_role"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["admin_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["admin_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recharge_offers: {
        Row: {
          card_number: string
          created_at: string
          created_by: string | null
          guardian_name: string
          id: string
          mobile_number: string
          status: string
          total_visits: number
          updated_at: string
          used_visits: number
        }
        Insert: {
          card_number: string
          created_at?: string
          created_by?: string | null
          guardian_name: string
          id?: string
          mobile_number: string
          status?: string
          total_visits?: number
          updated_at?: string
          used_visits?: number
        }
        Update: {
          card_number?: string
          created_at?: string
          created_by?: string | null
          guardian_name?: string
          id?: string
          mobile_number?: string
          status?: string
          total_visits?: number
          updated_at?: string
          used_visits?: number
        }
        Relationships: []
      }
      sales_transactions: {
        Row: {
          card_number: string
          created_at: string
          gross_sales: number
          id: string
          line_id: string | null
          major_group: string | null
          net_amount: number | null
          pos_station: string | null
          product_name: string
          store_type: string
          tax_amount: number | null
          transaction_date: string
          transaction_id: string
          upload_id: string
          user_name: string | null
        }
        Insert: {
          card_number: string
          created_at?: string
          gross_sales: number
          id?: string
          line_id?: string | null
          major_group?: string | null
          net_amount?: number | null
          pos_station?: string | null
          product_name: string
          store_type: string
          tax_amount?: number | null
          transaction_date: string
          transaction_id: string
          upload_id: string
          user_name?: string | null
        }
        Update: {
          card_number?: string
          created_at?: string
          gross_sales?: number
          id?: string
          line_id?: string | null
          major_group?: string | null
          net_amount?: number | null
          pos_station?: string | null
          product_name?: string
          store_type?: string
          tax_amount?: number | null
          transaction_date?: string
          transaction_id?: string
          upload_id?: string
          user_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sales_transactions_upload_id_fkey"
            columns: ["upload_id"]
            isOneToOne: false
            referencedRelation: "sales_uploads"
            referencedColumns: ["id"]
          },
        ]
      }
      sales_uploads: {
        Row: {
          created_at: string
          file_name: string
          id: string
          store_type: string
          total_gross_sales: number
          total_records: number
          upload_date: string
          uploaded_by: string | null
        }
        Insert: {
          created_at?: string
          file_name: string
          id?: string
          store_type: string
          total_gross_sales?: number
          total_records?: number
          upload_date: string
          uploaded_by?: string | null
        }
        Update: {
          created_at?: string
          file_name?: string
          id?: string
          store_type?: string
          total_gross_sales?: number
          total_records?: number
          upload_date?: string
          uploaded_by?: string | null
        }
        Relationships: []
      }
      stock_items: {
        Row: {
          created_at: string
          current_quantity: number
          id: string
          is_auto_deduct: boolean | null
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_quantity?: number
          id?: string
          is_auto_deduct?: boolean | null
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_quantity?: number
          id?: string
          is_auto_deduct?: boolean | null
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          movement_type: string
          quantity: number
          reason: string | null
          sock_size: string | null
          stock_item_id: string
          usage_date: string | null
          waiver_code: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type: string
          quantity: number
          reason?: string | null
          sock_size?: string | null
          stock_item_id: string
          usage_date?: string | null
          waiver_code?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type?: string
          quantity?: number
          reason?: string | null
          sock_size?: string | null
          stock_item_id?: string
          usage_date?: string | null
          waiver_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: false
            referencedRelation: "stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
      summer_class_enquiries: {
        Row: {
          created_at: string
          email: string
          enquiry_for: string
          id: string
          mobile_number: string
          notes: string | null
          number_of_participants: number
          parent_name: string
          participant_ages: number[]
          participant_names: string[]
          preferred_days: string[]
          preferred_time: string
        }
        Insert: {
          created_at?: string
          email: string
          enquiry_for?: string
          id?: string
          mobile_number: string
          notes?: string | null
          number_of_participants?: number
          parent_name: string
          participant_ages?: number[]
          participant_names?: string[]
          preferred_days?: string[]
          preferred_time: string
        }
        Update: {
          created_at?: string
          email?: string
          enquiry_for?: string
          id?: string
          mobile_number?: string
          notes?: string | null
          number_of_participants?: number
          parent_name?: string
          participant_ages?: number[]
          participant_names?: string[]
          preferred_days?: string[]
          preferred_time?: string
        }
        Relationships: []
      }
      trampoline_attendance: {
        Row: {
          created_at: string
          date: string
          employee_id: string
          extra_hours_minutes: number | null
          id: string
          is_late: boolean
          late_minutes: number | null
          late_reason: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          time_in: string | null
          time_out: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          date?: string
          employee_id: string
          extra_hours_minutes?: number | null
          id?: string
          is_late?: boolean
          late_minutes?: number | null
          late_reason?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          time_in?: string | null
          time_out?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          employee_id?: string
          extra_hours_minutes?: number | null
          id?: string
          is_late?: boolean
          late_minutes?: number | null
          late_reason?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          time_in?: string | null
          time_out?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "trampoline_attendance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "trampoline_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      trampoline_employees: {
        Row: {
          created_at: string
          designation: string | null
          email: string | null
          employment_type: string | null
          id: string
          is_active: boolean
          name: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          designation?: string | null
          email?: string | null
          employment_type?: string | null
          id?: string
          is_active?: boolean
          name: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          designation?: string | null
          email?: string | null
          employment_type?: string | null
          id?: string
          is_active?: boolean
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      trampoline_monthly_late_summary: {
        Row: {
          employee_id: string
          id: string
          late_count: number
          month: number
          total_extra_minutes: number
          total_late_minutes: number
          updated_at: string
          year: number
        }
        Insert: {
          employee_id: string
          id?: string
          late_count?: number
          month: number
          total_extra_minutes?: number
          total_late_minutes?: number
          updated_at?: string
          year: number
        }
        Update: {
          employee_id?: string
          id?: string
          late_count?: number
          month?: number
          total_extra_minutes?: number
          total_late_minutes?: number
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "trampoline_monthly_late_summary_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "trampoline_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      trampoline_schedules: {
        Row: {
          created_at: string
          created_by: string | null
          day_of_week: number
          day_off_type: string | null
          employee_id: string
          id: string
          is_day_off: boolean
          scheduled_end: string | null
          scheduled_start: string | null
          updated_at: string
          week_start_date: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          day_of_week: number
          day_off_type?: string | null
          employee_id: string
          id?: string
          is_day_off?: boolean
          scheduled_end?: string | null
          scheduled_start?: string | null
          updated_at?: string
          week_start_date: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day_of_week?: number
          day_off_type?: string | null
          employee_id?: string
          id?: string
          is_day_off?: boolean
          scheduled_end?: string | null
          scheduled_start?: string | null
          updated_at?: string
          week_start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "trampoline_schedules_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "trampoline_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      vr_attendance: {
        Row: {
          created_at: string
          date: string
          employee_id: string
          extra_hours_minutes: number | null
          id: string
          is_late: boolean
          late_minutes: number | null
          late_reason: string | null
          scheduled_end: string | null
          scheduled_start: string | null
          time_in: string | null
          time_out: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          date?: string
          employee_id: string
          extra_hours_minutes?: number | null
          id?: string
          is_late?: boolean
          late_minutes?: number | null
          late_reason?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          time_in?: string | null
          time_out?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          date?: string
          employee_id?: string
          extra_hours_minutes?: number | null
          id?: string
          is_late?: boolean
          late_minutes?: number | null
          late_reason?: string | null
          scheduled_end?: string | null
          scheduled_start?: string | null
          time_in?: string | null
          time_out?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "vr_attendance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "vr_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      vr_employees: {
        Row: {
          created_at: string
          designation: string | null
          email: string | null
          employment_type: string | null
          id: string
          is_active: boolean
          name: string
          phone: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          designation?: string | null
          email?: string | null
          employment_type?: string | null
          id?: string
          is_active?: boolean
          name: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          designation?: string | null
          email?: string | null
          employment_type?: string | null
          id?: string
          is_active?: boolean
          name?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      vr_monthly_late_summary: {
        Row: {
          employee_id: string
          id: string
          late_count: number
          month: number
          total_extra_minutes: number
          total_late_minutes: number
          updated_at: string
          year: number
        }
        Insert: {
          employee_id: string
          id?: string
          late_count?: number
          month: number
          total_extra_minutes?: number
          total_late_minutes?: number
          updated_at?: string
          year: number
        }
        Update: {
          employee_id?: string
          id?: string
          late_count?: number
          month?: number
          total_extra_minutes?: number
          total_late_minutes?: number
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "vr_monthly_late_summary_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "vr_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      vr_schedules: {
        Row: {
          created_at: string
          created_by: string | null
          day_of_week: number
          day_off_type: string | null
          employee_id: string
          id: string
          is_day_off: boolean
          scheduled_end: string | null
          scheduled_start: string | null
          updated_at: string
          week_start_date: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          day_of_week: number
          day_off_type?: string | null
          employee_id: string
          id?: string
          is_day_off?: boolean
          scheduled_end?: string | null
          scheduled_start?: string | null
          updated_at?: string
          week_start_date: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          day_of_week?: number
          day_off_type?: string | null
          employee_id?: string
          id?: string
          is_day_off?: boolean
          scheduled_end?: string | null
          scheduled_start?: string | null
          updated_at?: string
          week_start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "vr_schedules_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "vr_employees"
            referencedColumns: ["id"]
          },
        ]
      }
      vr_stock_items: {
        Row: {
          created_at: string
          current_quantity: number
          id: string
          name: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          current_quantity?: number
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_quantity?: number
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      vr_stock_movements: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          movement_type: string
          quantity: number
          reason: string | null
          stock_item_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type: string
          quantity: number
          reason?: string | null
          stock_item_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          movement_type?: string
          quantity?: number
          reason?: string | null
          stock_item_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vr_stock_movements_stock_item_id_fkey"
            columns: ["stock_item_id"]
            isOneToOne: false
            referencedRelation: "vr_stock_items"
            referencedColumns: ["id"]
          },
        ]
      }
      waivers: {
        Row: {
          accompanied_by: string
          card_number: string | null
          card_type: string | null
          check_in_time: string | null
          check_out_time: string | null
          created_at: string
          duration: number
          guardian_name: string
          id: string
          mobile_number: string
          occasion: string
          parent_email: string
          participants: Json
          signature: string
          sock_sizes: Json | null
          socks: string | null
          socks_count: number | null
          status: Database["public"]["Enums"]["waiver_status"]
          store_type: string | null
          terms_accepted: boolean
          updated_at: string
          waiver_code: string
          wrist_color: string
        }
        Insert: {
          accompanied_by?: string
          card_number?: string | null
          card_type?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          duration?: number
          guardian_name: string
          id?: string
          mobile_number: string
          occasion?: string
          parent_email: string
          participants?: Json
          signature: string
          sock_sizes?: Json | null
          socks?: string | null
          socks_count?: number | null
          status?: Database["public"]["Enums"]["waiver_status"]
          store_type?: string | null
          terms_accepted?: boolean
          updated_at?: string
          waiver_code: string
          wrist_color?: string
        }
        Update: {
          accompanied_by?: string
          card_number?: string | null
          card_type?: string | null
          check_in_time?: string | null
          check_out_time?: string | null
          created_at?: string
          duration?: number
          guardian_name?: string
          id?: string
          mobile_number?: string
          occasion?: string
          parent_email?: string
          participants?: Json
          signature?: string
          sock_sizes?: Json | null
          socks?: string | null
          socks_count?: number | null
          status?: Database["public"]["Enums"]["waiver_status"]
          store_type?: string | null
          terms_accepted?: boolean
          updated_at?: string
          waiver_code?: string
          wrist_color?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_admin_role: {
        Args: {
          _role: Database["public"]["Enums"]["admin_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_any_admin: { Args: { _user_id: string }; Returns: boolean }
      is_trampoline_admin: { Args: { _user_id: string }; Returns: boolean }
      is_vr_admin: { Args: { _user_id: string }; Returns: boolean }
    }
    Enums: {
      admin_role: "store_manager" | "super_admin" | "vr_store_manager"
      waiver_status: "pending" | "checked_in" | "checked_out"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      admin_role: ["store_manager", "super_admin", "vr_store_manager"],
      waiver_status: ["pending", "checked_in", "checked_out"],
    },
  },
} as const
