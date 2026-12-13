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
      comment_votes: {
        Row: {
          comment_id: string
          created_at: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          created_at?: string
          type: string
          user_id: string
        }
        Update: {
          comment_id?: string
          created_at?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comment_votes_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comment_votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_solution: boolean
          parent_id: string | null
          proposition_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_solution?: boolean
          parent_id?: string | null
          proposition_id: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_solution?: boolean
          parent_id?: string | null
          proposition_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_proposition_id_fkey"
            columns: ["proposition_id"]
            isOneToOne: false
            referencedRelation: "propositions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
      discover_categories: {
        Row: {
          category: string
          id: string
          sub_category: string
          universe: Database["public"]["Enums"]["universe_type"]
        }
        ComputedFields: never
        Insert: {
          category: string
          id?: string
          sub_category?: string
          universe: Database["public"]["Enums"]["universe_type"]
        }
        Update: {
          category?: string
          id?: string
          sub_category?: string
          universe?: Database["public"]["Enums"]["universe_type"]
        }
        Relationships: []
      }
      notifications: {
        Row: {
          body: string | null
          created_at: string
          email: string
          id: string
          link: string | null
          read_at: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          email: string
          id?: string
          link?: string | null
          read_at?: string | null
          title: string
          type: string
        }
        Update: {
          body?: string | null
          created_at?: string
          email?: string
          id?: string
          link?: string | null
          read_at?: string | null
          title?: string
          type?: string
        }
        Relationships: []
      }
      page_invitations: {
        Row: {
          created_at: string
          created_by: string
          expires_at: string
          id: string
          last_used_at: string | null
          max_uses: number | null
          page_id: string
          revoked_at: string | null
          token_hash: string
          used_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          last_used_at?: string | null
          max_uses?: number | null
          page_id: string
          revoked_at?: string | null
          token_hash: string
          used_count?: number
        }
        Update: {
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          last_used_at?: string | null
          max_uses?: number | null
          page_id?: string
          revoked_at?: string | null
          token_hash?: string
          used_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "page_invitations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_invitations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_invitations_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      page_members: {
        Row: {
          created_at: string
          created_by: string | null
          page_id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          page_id: string
          role: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          page_id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_members_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_members_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_members_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
      page_parent_requests: {
        Row: {
          child_page_id: string
          created_at: string
          id: string
          parent_page_id: string
          requested_by: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["page_parent_status"]
        }
        ComputedFields: never
        Insert: {
          child_page_id: string
          created_at?: string
          id?: string
          parent_page_id: string
          requested_by: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["page_parent_status"]
        }
        Update: {
          child_page_id?: string
          created_at?: string
          id?: string
          parent_page_id?: string
          requested_by?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["page_parent_status"]
        }
        Relationships: [
          {
            foreignKeyName: "page_parent_requests_child_page_id_fkey"
            columns: ["child_page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_parent_requests_parent_page_id_fkey"
            columns: ["parent_page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_parent_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_parent_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_parent_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_parent_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
      page_subscriptions: {
        Row: {
          created_at: string
          page_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          page_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          page_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_subscriptions_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
      page_verification_requests: {
        Row: {
          created_at: string
          id: string
          method: string
          page_id: string
          proof: string | null
          requested_by: string
          requester_note: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          reviewer_note: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          method: string
          page_id: string
          proof?: string | null
          requested_by: string
          requester_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          method?: string
          page_id?: string
          proof?: string | null
          requested_by?: string
          requester_note?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          reviewer_note?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_verification_requests_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_verification_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_verification_requests_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_verification_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "page_verification_requests_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
      pages: {
        Row: {
          category: string | null
          certification_type: string
          created_at: string
          description: string | null
          id: string
          is_verified: boolean
          name: string
          owner_id: string | null
          owner_notify_daily: boolean
          owner_vote_threshold: number | null
          parent_page_id: string | null
          reactivity_score: number | null
          slug: string | null
          visibility: string
          website_url: string | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          certification_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_verified?: boolean
          name: string
          owner_id?: string | null
          owner_notify_daily?: boolean
          owner_vote_threshold?: number | null
          parent_page_id?: string | null
          reactivity_score?: number | null
          slug?: string | null
          visibility?: string
          website_url?: string | null
        }
        Update: {
          category?: string | null
          certification_type?: string
          created_at?: string
          description?: string | null
          id?: string
          is_verified?: boolean
          name?: string
          owner_id?: string | null
          owner_notify_daily?: boolean
          owner_vote_threshold?: number | null
          parent_page_id?: string | null
          reactivity_score?: number | null
          slug?: string | null
          visibility?: string
          website_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pages_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pages_parent_page_id_fkey"
            columns: ["parent_page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      proposition_subscriptions: {
        Row: {
          created_at: string
          proposition_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          proposition_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          proposition_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "proposition_subscriptions_proposition_id_fkey"
            columns: ["proposition_id"]
            isOneToOne: false
            referencedRelation: "propositions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposition_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "proposition_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
      propositions: {
        Row: {
          author_id: string | null
          category: string | null
          created_at: string
          description: string | null
          id: string
          image_urls: Json | null
          notify_comments: boolean
          notify_solutions: boolean
          notify_volunteers: boolean
          page_id: string | null
          status: string
          sub_category: string | null
          title: string
          universe: Database["public"]["Enums"]["universe_type"] | null
          votes_count: number
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_urls?: Json | null
          notify_comments?: boolean
          notify_solutions?: boolean
          notify_volunteers?: boolean
          page_id?: string | null
          status?: string
          sub_category?: string | null
          title: string
          universe?: Database["public"]["Enums"]["universe_type"] | null
          votes_count?: number
        }
        Update: {
          author_id?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_urls?: Json | null
          notify_comments?: boolean
          notify_solutions?: boolean
          notify_volunteers?: boolean
          page_id?: string | null
          status?: string
          sub_category?: string | null
          title?: string
          universe?: Database["public"]["Enums"]["universe_type"] | null
          votes_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "propositions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propositions_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propositions_page_id_fkey"
            columns: ["page_id"]
            isOneToOne: false
            referencedRelation: "pages"
            referencedColumns: ["id"]
          },
        ]
      }
      translations: {
        Row: {
          char_count: number
          created_at: string
          id: string
          source_field: string
          source_id: string
          source_lang: string
          source_table: string
          target_lang: string
          translated_text: string
        }
        ComputedFields: never
        Insert: {
          char_count?: number
          created_at?: string
          id?: string
          source_field: string
          source_id: string
          source_lang: string
          source_table: string
          target_lang: string
          translated_text: string
        }
        Update: {
          char_count?: number
          created_at?: string
          id?: string
          source_field?: string
          source_id?: string
          source_lang?: string
          source_table?: string
          target_lang?: string
          translated_text?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string
          id: string
          level: number
          onboarding_completed_at: string | null
          onboarding_profile_completed_at: string | null
          onboarding_version: number
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email: string
          id: string
          level?: number
          onboarding_completed_at?: string | null
          onboarding_profile_completed_at?: string | null
          onboarding_version?: number
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string
          id?: string
          level?: number
          onboarding_completed_at?: string | null
          onboarding_profile_completed_at?: string | null
          onboarding_version?: number
          username?: string | null
        }
        Relationships: []
      }
      volunteers: {
        Row: {
          created_at: string
          proposition_id: string
          skills_offered: string | null
          status: Database["public"]["Enums"]["volunteer_status"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          proposition_id: string
          skills_offered?: string | null
          status?: Database["public"]["Enums"]["volunteer_status"]
          user_id: string
        }
        Update: {
          created_at?: string
          proposition_id?: string
          skills_offered?: string | null
          status?: Database["public"]["Enums"]["volunteer_status"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "volunteers_proposition_id_fkey"
            columns: ["proposition_id"]
            isOneToOne: false
            referencedRelation: "propositions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "volunteers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "volunteers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
      votes: {
        Row: {
          created_at: string
          proposition_id: string
          type: Database["public"]["Enums"]["vote_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          proposition_id: string
          type: Database["public"]["Enums"]["vote_type"]
          user_id: string
        }
        Update: {
          created_at?: string
          proposition_id?: string
          type?: Database["public"]["Enums"]["vote_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "votes_proposition_id_fkey"
            columns: ["proposition_id"]
            isOneToOne: false
            referencedRelation: "propositions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "votes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users_public"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      users_public: {
        Row: {
          avatar_url: string | null
          created_at: string | null
          id: string | null
          level: number | null
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string | null
          id?: string | null
          level?: number | null
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string | null
          id?: string | null
          level?: number | null
          username?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_read_page: { Args: { _page_id: string }; Returns: boolean }
      get_page_invitation_preview: { Args: { p_token: string }; Returns: Json }
      get_proposition_counts_by_universe: {
        Args: Record<PropertyKey, never>
        Returns: {
          count: number
          universe: string
        }[]
      }
      is_page_member: {
        Args: { _page_id: string; _user_id?: string }
        Returns: boolean
      }
      is_page_owner: {
        Args: { _page_id: string; _user_id?: string }
        Returns: boolean
      }
      purge_old_notifications: {
        Args: { retention_days?: number }
        Returns: number
      }
      redeem_page_invitation: { Args: { p_token: string }; Returns: Json }
      set_comment_solution_atomic: {
        Args: {
          p_actor_user_id: string
          p_comment_id: string
          p_next_value: boolean
          p_proposition_id: string
        }
        Returns: {
          ok: boolean
        }[]
      }
      show_limit: { Args: Record<PropertyKey, never>; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      toggle_proposition_vote: {
        Args: { p_proposition_id: string }
        Returns: Json
      }
      toggle_vote: {
        Args: { p_proposition_id: string; p_user_id: string }
        Returns: {
          has_voted: boolean
          new_vote_count: number
        }[]
      }
    }
    Enums: {
      page_parent_status: "pending" | "approved" | "rejected"
      proposition_status: "Open" | "Done" | "Won't Do" | "In Progress"
      universe_type:
        | "MOBILITY_TRAVEL"
        | "PUBLIC_SERVICES"
        | "TECH_PRODUCTS"
        | "CONSUMPTION"
        | "LOCAL_LIFE"
        | "ENERGY_UTILITIES"
        | "MEDIA_CULTURE"
        | "HOUSING_REAL_ESTATE"
        | "PROFESSIONAL_LIFE"
        | "LUXE_LIFESTYLE"
        | "FINANCE_INVESTMENT"
        | "INNOVATION_LAB"
      volunteer_status: "Pending" | "Accepted"
      vote_type: "Upvote" | "Downvote"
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
      page_parent_status: ["pending", "approved", "rejected"],
      proposition_status: ["Open", "Done", "Won't Do", "In Progress"],
      universe_type: [
        "MOBILITY_TRAVEL",
        "PUBLIC_SERVICES",
        "TECH_PRODUCTS",
        "CONSUMPTION",
        "LOCAL_LIFE",
        "ENERGY_UTILITIES",
        "MEDIA_CULTURE",
        "HOUSING_REAL_ESTATE",
        "PROFESSIONAL_LIFE",
        "LUXE_LIFESTYLE",
        "FINANCE_INVESTMENT",
        "INNOVATION_LAB",
      ],
      volunteer_status: ["Pending", "Accepted"],
      vote_type: ["Upvote", "Downvote"],
    },
  },
} as const
