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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      conversations: {
        Row: {
          buyer_id: string
          created_at: string
          id: string
          last_message_at: string
          store_id: string
        }
        ComputedFields: never
        Insert: {
          buyer_id?: string
          created_at?: string
          id?: string
          last_message_at?: string
          store_id: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          id?: string
          last_message_at?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_buyer_id_fkey"
            columns: ["buyer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "conversations_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      event_rsvps: {
        Row: {
          created_at: string
          event_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "event_rsvps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          cancelled_at: string | null
          capacity: number
          created_at: string
          id: string
          image_url: string | null
          location: string
          rsvp_count: number
          starts_at: string
          store_id: string | null
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cancelled_at?: string | null
          capacity: number
          created_at?: string
          id?: string
          image_url?: string | null
          location: string
          rsvp_count?: number
          starts_at: string
          store_id?: string | null
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          cancelled_at?: string | null
          capacity?: number
          created_at?: string
          id?: string
          image_url?: string | null
          location?: string
          rsvp_count?: number
          starts_at?: string
          store_id?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          created_at: string
          product_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          product_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          product_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "favorites_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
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
      itineraries: {
        Row: {
          created_at: string
          id: string
          start_time: string
          title: string
          trip_date: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          start_time?: string
          title?: string
          trip_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          start_time?: string
          title?: string
          trip_date?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "itineraries_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      itinerary_stops: {
        Row: {
          created_at: string
          id: string
          itinerary_id: string
          position: number
          store_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          itinerary_id: string
          position: number
          store_id: string
        }
        Update: {
          created_at?: string
          id?: string
          itinerary_id?: string
          position?: number
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "itinerary_stops_itinerary_id_fkey"
            columns: ["itinerary_id"]
            isOneToOne: false
            referencedRelation: "itineraries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "itinerary_stops_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      messages: {
        Row: {
          body: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Update: {
          body?: string
          conversation_id?: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      points_ledger: {
        Row: {
          created_at: string
          delta: number
          id: string
          reason: string
          redemption_id: string | null
          stamp_id: string | null
          store_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delta: number
          id?: string
          reason: string
          redemption_id?: string | null
          stamp_id?: string | null
          store_id?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          delta?: number
          id?: string
          reason?: string
          redemption_id?: string | null
          stamp_id?: string | null
          store_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "points_ledger_redemption_id_fkey"
            columns: ["redemption_id"]
            isOneToOne: true
            referencedRelation: "redemptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_stamp_id_fkey"
            columns: ["stamp_id"]
            isOneToOne: true
            referencedRelation: "stamps"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "points_ledger_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          archived_at: string | null
          category: string
          created_at: string
          id: string
          image_url: string | null
          is_gift: boolean
          lead_time: string
          material: string
          name: string
          origin: string
          price: number
          rating: number
          review_count: number
          stock: number
          store_id: string
          story: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          category: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_gift?: boolean
          lead_time?: string
          material?: string
          name: string
          origin?: string
          price: number
          rating?: number
          review_count?: number
          stock?: number
          store_id: string
          story?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          category?: string
          created_at?: string
          id?: string
          image_url?: string | null
          is_gift?: boolean
          lead_time?: string
          material?: string
          name?: string
          origin?: string
          price?: number
          rating?: number
          review_count?: number
          stock?: number
          store_id?: string
          story?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string
          id: string
          interests: string[]
          is_admin: boolean
          location_alerts: boolean
          points_balance: number
          role: Database["public"]["Enums"]["user_role"]
          shopping_style: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id: string
          interests?: string[]
          is_admin?: boolean
          location_alerts?: boolean
          points_balance?: number
          role?: Database["public"]["Enums"]["user_role"]
          shopping_style?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string
          id?: string
          interests?: string[]
          is_admin?: boolean
          location_alerts?: boolean
          points_balance?: number
          role?: Database["public"]["Enums"]["user_role"]
          shopping_style?: string
          updated_at?: string
        }
        Relationships: []
      }
      redemptions: {
        Row: {
          cost_points: number
          created_at: string
          id: string
          reward_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cost_points: number
          created_at?: string
          id?: string
          reward_id: string
          user_id: string
        }
        Update: {
          cost_points?: number
          created_at?: string
          id?: string
          reward_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "redemptions_reward_id_fkey"
            columns: ["reward_id"]
            isOneToOne: false
            referencedRelation: "rewards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "redemptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reservations: {
        Row: {
          created_at: string
          id: string
          product_id: string
          quantity: number
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          quantity: number
          status?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          quantity?: number
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          body: string
          created_at: string
          id: string
          photo_url: string | null
          product_id: string | null
          rating: number
          store_id: string
          user_id: string
          verified_visit: boolean
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          photo_url?: string | null
          product_id?: string | null
          rating: number
          store_id: string
          user_id?: string
          verified_visit?: boolean
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          photo_url?: string | null
          product_id?: string | null
          rating?: number
          store_id?: string
          user_id?: string
          verified_visit?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_store_id_fkey"
            columns: ["product_id", "store_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id", "store_id"]
          },
          {
            foreignKeyName: "reviews_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      rewards: {
        Row: {
          cost_points: number
          created_at: string
          id: string
          is_active: boolean
          note: string
          repeatable: boolean
          store_id: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          cost_points: number
          created_at?: string
          id?: string
          is_active?: boolean
          note?: string
          repeatable?: boolean
          store_id?: string | null
          title: string
        }
        Update: {
          cost_points?: number
          created_at?: string
          id?: string
          is_active?: boolean
          note?: string
          repeatable?: boolean
          store_id?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "rewards_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stamps: {
        Row: {
          created_at: string
          id: string
          points_awarded: number
          stamp_date: string
          store_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          points_awarded: number
          stamp_date?: string
          store_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          points_awarded?: number
          stamp_date?: string
          store_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "stamps_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stamps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      store_qr_tokens: {
        Row: {
          created_at: string
          manual_code: string
          store_id: string
          token: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          manual_code?: string
          store_id: string
          token?: string
        }
        Update: {
          created_at?: string
          manual_code?: string
          store_id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_qr_tokens_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_verifications: {
        Row: {
          created_at: string
          id: string
          made_in: string
          maker_name: string
          review_note: string | null
          reviewed_at: string | null
          status: string
          store_id: string
          submitted_by: string
          workshop_photo_path: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          made_in: string
          maker_name: string
          review_note?: string | null
          reviewed_at?: string | null
          status?: string
          store_id: string
          submitted_by: string
          workshop_photo_path: string
        }
        Update: {
          created_at?: string
          id?: string
          made_in?: string
          maker_name?: string
          review_note?: string | null
          reviewed_at?: string | null
          status?: string
          store_id?: string
          submitted_by?: string
          workshop_photo_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_verifications_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_verifications_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          category: string
          city: string
          created_at: string
          description: string
          id: string
          image_url: string | null
          lat: number | null
          lng: number | null
          location: unknown
          maker_story: string | null
          maker_story_title: string | null
          name: string
          owner_id: string
          province: string
          rating: number
          review_count: number
          specialty: string
          tags: string[]
          updated_at: string
          verification_made_in: string | null
          verification_maker_name: string | null
          verification_photo_url: string | null
          verification_status: Database["public"]["Enums"]["verification_status"]
          verification_submitted_at: string | null
        }
        ComputedFields: never
        Insert: {
          category: string
          city?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          lat?: never
          lng?: never
          location: unknown
          maker_story?: string | null
          maker_story_title?: string | null
          name: string
          owner_id: string
          province?: string
          rating?: number
          review_count?: number
          specialty?: string
          tags?: string[]
          updated_at?: string
          verification_made_in?: string | null
          verification_maker_name?: string | null
          verification_photo_url?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verification_submitted_at?: string | null
        }
        Update: {
          category?: string
          city?: string
          created_at?: string
          description?: string
          id?: string
          image_url?: string | null
          lat?: never
          lng?: never
          location?: unknown
          maker_story?: string | null
          maker_story_title?: string | null
          name?: string
          owner_id?: string
          province?: string
          rating?: number
          review_count?: number
          specialty?: string
          tags?: string[]
          updated_at?: string
          verification_made_in?: string | null
          verification_maker_name?: string | null
          verification_photo_url?: string | null
          verification_status?: Database["public"]["Enums"]["verification_status"]
          verification_submitted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stores_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: true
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
      cancel_rsvp: { Args: { p_event_id: string }; Returns: Json }
      claim_stamp_for_user: {
        Args: { p_token: string; p_user_id: string }
        Returns: Json
      }
      get_public_profiles: {
        Args: { p_ids: string[] }
        Returns: {
          avatar_url: string
          display_name: string
          id: string
        }[]
      }
      mark_conversation_read: {
        Args: { p_conversation_id: string }
        Returns: number
      }
      my_conversations: {
        Args: Record<PropertyKey, never>
        Returns: {
          buyer_id: string
          buyer_name: string
          i_am_seller: boolean
          id: string
          last_message: string
          last_message_at: string
          last_sender_id: string
          store_id: string
          store_image: string
          store_name: string
          unread: number
        }[]
      }
      passport_summary: {
        Args: Record<PropertyKey, never>
        Returns: {
          level: string
          new_stores_this_month: number
          points_balance: number
          stores_stamped: number
          stores_total: number
          visits: number
        }[]
      }
      redeem_reward: { Args: { p_reward_id: string }; Returns: Json }
      rsvp_event: { Args: { p_event_id: string }; Returns: Json }
      search_stores: {
        Args: {
          p_category?: string
          p_lat?: number
          p_lng?: number
          p_max_km?: number
          p_max_price?: number
          p_query?: string
          p_verified_only?: boolean
        }
        Returns: {
          category: string
          city: string
          description: string
          distance_km: number
          id: string
          image_url: string
          lat: number
          lng: number
          min_price: number
          name: string
          province: string
          rating: number
          review_count: number
          specialty: string
          tags: string[]
          verification_status: Database["public"]["Enums"]["verification_status"]
        }[]
      }
      seller_dashboard_stats: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      start_conversation: { Args: { p_store_id: string }; Returns: string }
      submit_store_verification: {
        Args: { p_made_in: string; p_maker_name: string; p_photo_url: string }
        Returns: Database["public"]["Enums"]["verification_status"]
      }
    }
    Enums: {
      user_role: "buyer" | "seller"
      verification_status: "not_submitted" | "pending" | "verified"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      user_role: ["buyer", "seller"],
      verification_status: ["not_submitted", "pending", "verified"],
    },
  },
} as const
