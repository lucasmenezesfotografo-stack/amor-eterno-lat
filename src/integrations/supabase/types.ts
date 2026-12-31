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
      activation_code_usage: {
        Row: {
          activation_code_id: string
          created_at: string
          gift_page_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          activation_code_id: string
          created_at?: string
          gift_page_id: string
          id?: string
        }
        Update: {
          activation_code_id?: string
          created_at?: string
          gift_page_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "activation_code_usage_activation_code_id_fkey"
            columns: ["activation_code_id"]
            isOneToOne: false
            referencedRelation: "activation_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activation_code_usage_gift_page_id_fkey"
            columns: ["gift_page_id"]
            isOneToOne: true
            referencedRelation: "gift_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      activation_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          expires_at: string | null
          id: string
          is_active: boolean
          uses_remaining: number | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          uses_remaining?: number | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          expires_at?: string | null
          id?: string
          is_active?: boolean
          uses_remaining?: number | null
        }
        Relationships: []
      }
      gift_page_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          gift_page_id: string
          id: string
          paid_at: string
          status: Database["public"]["Enums"]["payment_status"]
          stripe_customer_id: string | null
          stripe_session_id: string | null
          stripe_subscription_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          gift_page_id: string
          id?: string
          paid_at?: string
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_customer_id?: string | null
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
        }
        Update: {
          created_at?: string
          expires_at?: string
          gift_page_id?: string
          id?: string
          paid_at?: string
          status?: Database["public"]["Enums"]["payment_status"]
          stripe_customer_id?: string | null
          stripe_session_id?: string | null
          stripe_subscription_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "gift_page_subscriptions_gift_page_id_fkey"
            columns: ["gift_page_id"]
            isOneToOne: true
            referencedRelation: "gift_pages"
            referencedColumns: ["id"]
          },
        ]
      }
      gift_pages: {
        Row: {
          cover_photo_position: string | null
          cover_photo_url: string | null
          created_at: string
          expires_at: string | null
          id: string
          is_active: boolean
          love_letter: string | null
          memories: Json | null
          names_position: string | null
          paid_at: string | null
          partner_name: string
          slug: string
          soundtrack_name: string | null
          soundtrack_url: string | null
          spotify_link: string | null
          start_date: string
          stripe_payment_intent_id: string | null
          user_id: string | null
          your_name: string
          youtube_video_id: string | null
        }
        ComputedFields: never
        Insert: {
          cover_photo_position?: string | null
          cover_photo_url?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          love_letter?: string | null
          memories?: Json | null
          names_position?: string | null
          paid_at?: string | null
          partner_name: string
          slug: string
          soundtrack_name?: string | null
          soundtrack_url?: string | null
          spotify_link?: string | null
          start_date: string
          stripe_payment_intent_id?: string | null
          user_id?: string | null
          your_name: string
          youtube_video_id?: string | null
        }
        Update: {
          cover_photo_position?: string | null
          cover_photo_url?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          is_active?: boolean
          love_letter?: string | null
          memories?: Json | null
          names_position?: string | null
          paid_at?: string | null
          partner_name?: string
          slug?: string
          soundtrack_name?: string | null
          soundtrack_url?: string | null
          spotify_link?: string | null
          start_date?: string
          stripe_payment_intent_id?: string | null
          user_id?: string | null
          your_name?: string
          youtube_video_id?: string | null
        }
        Relationships: []
      }
      usdt_payments: {
        Row: {
          amount: number
          created_at: string
          from_address: string | null
          gift_page_id: string
          id: string
          tx_hash: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          from_address?: string | null
          gift_page_id: string
          id?: string
          tx_hash: string
        }
        Update: {
          amount?: number
          created_at?: string
          from_address?: string | null
          gift_page_id?: string
          id?: string
          tx_hash?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      payment_status: "active" | "expired" | "cancelled"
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
      payment_status: ["active", "expired", "cancelled"],
    },
  },
} as const
