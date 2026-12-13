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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          value: string
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: number
          property_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          college_or_company: string
          created_at: string
          email: string
          id: string
          legacy_id: string | null
          monthly_budget: number
          name: string
          phone: string
          preferred_city: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          college_or_company?: string
          created_at?: string
          email?: string
          id: string
          legacy_id?: string | null
          monthly_budget?: number
          name?: string
          phone?: string
          preferred_city?: string
          updated_at?: string
        }
        Update: {
          college_or_company?: string
          created_at?: string
          email?: string
          id?: string
          legacy_id?: string | null
          monthly_budget?: number
          name?: string
          phone?: string
          preferred_city?: string
          updated_at?: string
        }
        Relationships: []
      }
      properties: {
        Row: {
          address: string
          availability: string
          available_beds: number
          city: string
          created_at: string
          description: string
          duplicate_suspected: boolean
          facilities: NonNullable<Json>
          featured: boolean
          food_details: string
          food_included: boolean
          gender_allowed: string
          house_rules: NonNullable<Json>
          id: string
          images: NonNullable<Json>
          lat: number
          lng: number
          locality: string
          monthly_rent: number
          name: string
          nearby_hub: string
          owner_email: string
          owner_id: string | null
          owner_name: string
          owner_phone: string
          owner_verified: boolean
          owner_whatsapp: string
          property_type: string
          rating: number
          review_count: number
          room_types: NonNullable<Json>
          security_deposit: number
          security_details: string
          verification_notes: string | null
          verification_status: string
        }
        ComputedFields: never
        Insert: {
          address: string
          availability?: string
          available_beds?: number
          city: string
          created_at?: string
          description: string
          duplicate_suspected?: boolean
          facilities?: NonNullable<Json>
          featured?: boolean
          food_details?: string
          food_included?: boolean
          gender_allowed: string
          house_rules?: NonNullable<Json>
          id: string
          images?: NonNullable<Json>
          lat: number
          lng: number
          locality: string
          monthly_rent: number
          name: string
          nearby_hub: string
          owner_email: string
          owner_id?: string | null
          owner_name: string
          owner_phone: string
          owner_verified?: boolean
          owner_whatsapp: string
          property_type: string
          rating?: number
          review_count?: number
          room_types?: NonNullable<Json>
          security_deposit: number
          security_details?: string
          verification_notes?: string | null
          verification_status?: string
        }
        Update: {
          address?: string
          availability?: string
          available_beds?: number
          city?: string
          created_at?: string
          description?: string
          duplicate_suspected?: boolean
          facilities?: NonNullable<Json>
          featured?: boolean
          food_details?: string
          food_included?: boolean
          gender_allowed?: string
          house_rules?: NonNullable<Json>
          id?: string
          images?: NonNullable<Json>
          lat?: number
          lng?: number
          locality?: string
          monthly_rent?: number
          name?: string
          nearby_hub?: string
          owner_email?: string
          owner_id?: string | null
          owner_name?: string
          owner_phone?: string
          owner_verified?: boolean
          owner_whatsapp?: string
          property_type?: string
          rating?: number
          review_count?: number
          room_types?: NonNullable<Json>
          security_deposit?: number
          security_details?: string
          verification_notes?: string | null
          verification_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "properties_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      property_reports: {
        Row: {
          created_at: string
          details: string
          id: string
          property_id: string
          property_name: string
          reason: string
          reported_by: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details: string
          id: string
          property_id: string
          property_name: string
          reason: string
          reported_by: string
          status?: string
        }
        Update: {
          created_at?: string
          details?: string
          id?: string
          property_id?: string
          property_name?: string
          reason?: string
          reported_by?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_reports_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          author: string
          author_id: string | null
          categories: Json | null
          comment: string
          created_at: string
          date: string
          id: string
          property_id: string
          rating: number
          role: string
          status: string
        }
        ComputedFields: never
        Insert: {
          author: string
          author_id?: string | null
          categories?: Json | null
          comment: string
          created_at?: string
          date: string
          id: string
          property_id: string
          rating: number
          role?: string
          status?: string
        }
        Update: {
          author?: string
          author_id?: string | null
          categories?: Json | null
          comment?: string
          created_at?: string
          date?: string
          id?: string
          property_id?: string
          rating?: number
          role?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      roommate_requests: {
        Row: {
          created_at: string
          direction: string
          id: string
          message: string
          sender_budget: number | null
          sender_college: string | null
          sender_locality: string | null
          sender_name: string
          sender_profile_id: string | null
          sender_user_id: string | null
          status: string
          target_name: string
          target_profile_id: string
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction?: string
          id: string
          message: string
          sender_budget?: number | null
          sender_college?: string | null
          sender_locality?: string | null
          sender_name: string
          sender_profile_id?: string | null
          sender_user_id?: string | null
          status?: string
          target_name: string
          target_profile_id: string
          target_user_id?: string | null
        }
        Update: {
          created_at?: string
          direction?: string
          id?: string
          message?: string
          sender_budget?: number | null
          sender_college?: string | null
          sender_locality?: string | null
          sender_name?: string
          sender_profile_id?: string | null
          sender_user_id?: string | null
          status?: string
          target_name?: string
          target_profile_id?: string
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "roommate_requests_sender_user_id_fkey"
            columns: ["sender_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roommate_requests_target_profile_id_fkey"
            columns: ["target_profile_id"]
            isOneToOne: false
            referencedRelation: "roommates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "roommate_requests_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      roommates: {
        Row: {
          age: number
          avatar_bg: string | null
          bio: string
          city: string
          cleanliness: string
          created_at: string
          diet_preference: string
          display_name: string
          gender: string
          hobbies: NonNullable<Json>
          id: string
          institution_or_company: string
          is_demo: boolean
          lifestyle_tags: NonNullable<Json>
          max_budget: number
          move_in_month: string
          occupation: string
          preferred_locality: string
          room_sharing_preference: string
          sleep_schedule: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          age?: number
          avatar_bg?: string | null
          bio: string
          city: string
          cleanliness?: string
          created_at?: string
          diet_preference: string
          display_name: string
          gender?: string
          hobbies?: NonNullable<Json>
          id: string
          institution_or_company: string
          is_demo?: boolean
          lifestyle_tags?: NonNullable<Json>
          max_budget: number
          move_in_month: string
          occupation: string
          preferred_locality: string
          room_sharing_preference: string
          sleep_schedule: string
          user_id?: string | null
        }
        Update: {
          age?: number
          avatar_bg?: string | null
          bio?: string
          city?: string
          cleanliness?: string
          created_at?: string
          diet_preference?: string
          display_name?: string
          gender?: string
          hobbies?: NonNullable<Json>
          id?: string
          institution_or_company?: string
          is_demo?: boolean
          lifestyle_tags?: NonNullable<Json>
          max_budget?: number
          move_in_month?: string
          occupation?: string
          preferred_locality?: string
          room_sharing_preference?: string
          sleep_schedule?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "roommates_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      visit_requests: {
        Row: {
          created_at: string
          id: string
          notes: string
          owner_id: string | null
          property_id: string
          property_name: string
          status: string
          tenant_email: string
          tenant_id: string | null
          tenant_name: string
          time_slot: string
          visit_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          notes?: string
          owner_id?: string | null
          property_id: string
          property_name: string
          status?: string
          tenant_email: string
          tenant_id?: string | null
          tenant_name: string
          time_slot: string
          visit_date: string
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string
          owner_id?: string | null
          property_id?: string
          property_name?: string
          status?: string
          tenant_email?: string
          tenant_id?: string | null
          tenant_name?: string
          time_slot?: string
          visit_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "visit_requests_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_requests_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "visit_requests_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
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
      app_role: "admin" | "owner" | "student"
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
      app_role: ["admin", "owner", "student"],
    },
  },
} as const
