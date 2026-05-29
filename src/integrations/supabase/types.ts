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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      admin_actions_log: {
        Row: {
          action: string
          admin_id: string
          created_at: string
          details: Json
          id: string
          target_id: string
          target_type: string
        }
        Insert: {
          action: string
          admin_id: string
          created_at?: string
          details?: Json
          id?: string
          target_id: string
          target_type: string
        }
        Update: {
          action?: string
          admin_id?: string
          created_at?: string
          details?: Json
          id?: string
          target_id?: string
          target_type?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          created_at: string
          id: string
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          role: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          role: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: string
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      app_categories: {
        Row: {
          created_at: string
          icon: string | null
          id: string
          is_active: boolean
          name_en: string
          name_mk: string
          name_sq: string
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name_en: string
          name_mk: string
          name_sq: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          icon?: string | null
          id?: string
          is_active?: boolean
          name_en?: string
          name_mk?: string
          name_sq?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      app_versions: {
        Row: {
          force_update: boolean
          id: string
          latest_version: string
          min_version: string
          platform: string
          release_notes: string | null
          released_at: string
        }
        Insert: {
          force_update?: boolean
          id?: string
          latest_version: string
          min_version: string
          platform: string
          release_notes?: string | null
          released_at?: string
        }
        Update: {
          force_update?: boolean
          id?: string
          latest_version?: string
          min_version?: string
          platform?: string
          release_notes?: string | null
          released_at?: string
        }
        Relationships: []
      }
      banners: {
        Row: {
          created_at: string
          created_by: string
          ends_at: string
          id: string
          image_url: string | null
          is_active: boolean
          link: string | null
          position: number
          starts_at: string
          subtitle: string | null
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          ends_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          link?: string | null
          position?: number
          starts_at?: string
          subtitle?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          ends_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          link?: string | null
          position?: number
          starts_at?: string
          subtitle?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      bookings: {
        Row: {
          booking_date: string
          booking_time: string
          branch_id: string | null
          business_id: string
          cancellation_reason: string | null
          created_at: string
          id: string
          notes: string | null
          rescheduled_from: string | null
          service_id: string | null
          staff_id: string | null
          status: Database["public"]["Enums"]["booking_status"]
          total_price: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          booking_date: string
          booking_time: string
          branch_id?: string | null
          business_id: string
          cancellation_reason?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          rescheduled_from?: string | null
          service_id?: string | null
          staff_id?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          total_price?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          booking_date?: string
          booking_time?: string
          branch_id?: string | null
          business_id?: string
          cancellation_reason?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          rescheduled_from?: string | null
          service_id?: string | null
          staff_id?: string | null
          status?: Database["public"]["Enums"]["booking_status"]
          total_price?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bookings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bookings_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          business_id: string
          city: string | null
          created_at: string
          id: string
          is_active: boolean
          is_main: boolean
          lat: number | null
          lng: number | null
          name: string
          opening_hours: Json
          phone: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          business_id: string
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_main?: boolean
          lat?: number | null
          lng?: number | null
          name: string
          opening_hours?: Json
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          business_id?: string
          city?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          is_main?: boolean
          lat?: number | null
          lng?: number | null
          name?: string
          opening_hours?: Json
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      broadcasts: {
        Row: {
          audience: string
          body: string
          city: string | null
          created_at: string
          created_by: string
          id: string
          recipient_count: number
          scheduled_at: string | null
          sent_at: string | null
          title: string
        }
        Insert: {
          audience?: string
          body: string
          city?: string | null
          created_at?: string
          created_by: string
          id?: string
          recipient_count?: number
          scheduled_at?: string | null
          sent_at?: string | null
          title: string
        }
        Update: {
          audience?: string
          body?: string
          city?: string | null
          created_at?: string
          created_by?: string
          id?: string
          recipient_count?: number
          scheduled_at?: string | null
          sent_at?: string | null
          title?: string
        }
        Relationships: []
      }
      bug_reports: {
        Row: {
          created_at: string
          description: string
          id: string
          screenshot_url: string | null
          severity: string
          status: string
          title: string
          updated_at: string
          url: string | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          screenshot_url?: string | null
          severity?: string
          status?: string
          title: string
          updated_at?: string
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          screenshot_url?: string | null
          severity?: string
          status?: string
          title?: string
          updated_at?: string
          url?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      business_audit_log: {
        Row: {
          action: string
          actor_id: string
          business_id: string
          created_at: string
          id: string
          new_status: string | null
          reason: string | null
        }
        Insert: {
          action: string
          actor_id: string
          business_id: string
          created_at?: string
          id?: string
          new_status?: string | null
          reason?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          business_id?: string
          created_at?: string
          id?: string
          new_status?: string | null
          reason?: string | null
        }
        Relationships: []
      }
      business_blacklist: {
        Row: {
          business_id: string
          created_at: string
          id: string
          reason: string | null
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_blacklist_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_holidays: {
        Row: {
          branch_id: string | null
          business_id: string
          created_at: string
          ends_on: string
          id: string
          reason: string | null
          staff_id: string | null
          starts_on: string
        }
        Insert: {
          branch_id?: string | null
          business_id: string
          created_at?: string
          ends_on: string
          id?: string
          reason?: string | null
          staff_id?: string | null
          starts_on: string
        }
        Update: {
          branch_id?: string | null
          business_id?: string
          created_at?: string
          ends_on?: string
          id?: string
          reason?: string | null
          staff_id?: string | null
          starts_on?: string
        }
        Relationships: []
      }
      business_metrics_daily: {
        Row: {
          avg_rating: number
          bookings_cancelled: number
          bookings_completed: number
          bookings_no_show: number
          bookings_total: number
          business_id: string
          conversion_rate: number
          id: string
          metric_date: string
          new_customers: number
          returning_customers: number
          revenue: number
          reviews_count: number
          updated_at: string
        }
        Insert: {
          avg_rating?: number
          bookings_cancelled?: number
          bookings_completed?: number
          bookings_no_show?: number
          bookings_total?: number
          business_id: string
          conversion_rate?: number
          id?: string
          metric_date: string
          new_customers?: number
          returning_customers?: number
          revenue?: number
          reviews_count?: number
          updated_at?: string
        }
        Update: {
          avg_rating?: number
          bookings_cancelled?: number
          bookings_completed?: number
          bookings_no_show?: number
          bookings_total?: number
          business_id?: string
          conversion_rate?: number
          id?: string
          metric_date?: string
          new_customers?: number
          returning_customers?: number
          revenue?: number
          reviews_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      business_modes: {
        Row: {
          block_new_bookings: boolean
          business_id: string
          created_at: string
          created_by: string | null
          ends_at: string | null
          id: string
          is_active: boolean
          message_to_customers: string | null
          mode: string
          notify_existing: boolean
          reason: string | null
          starts_at: string
        }
        Insert: {
          block_new_bookings?: boolean
          business_id: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          message_to_customers?: string | null
          mode: string
          notify_existing?: boolean
          reason?: string | null
          starts_at?: string
        }
        Update: {
          block_new_bookings?: boolean
          business_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string | null
          id?: string
          is_active?: boolean
          message_to_customers?: string | null
          mode?: string
          notify_existing?: boolean
          reason?: string | null
          starts_at?: string
        }
        Relationships: []
      }
      business_products: {
        Row: {
          business_id: string
          category: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price: number
          sort_order: number
          stock: number | null
          updated_at: string
        }
        Insert: {
          business_id: string
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price?: number
          sort_order?: number
          stock?: number | null
          updated_at?: string
        }
        Update: {
          business_id?: string
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price?: number
          sort_order?: number
          stock?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      business_subscriptions: {
        Row: {
          business_id: string
          created_at: string
          current_period_end: string
          current_period_start: string
          cycle: string
          id: string
          plan_id: string
          status: string
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          cycle?: string
          id?: string
          plan_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          current_period_end?: string
          current_period_start?: string
          cycle?: string
          id?: string
          plan_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      business_team_members: {
        Row: {
          business_id: string
          created_at: string
          id: string
          invited_by: string | null
          permissions: Json
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          invited_by?: string | null
          permissions?: Json
          role?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          invited_by?: string | null
          permissions?: Json
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      businesses: {
        Row: {
          address: string | null
          amenities: Json
          badges: string[]
          cancellation_window_hours: number
          category: string
          city: string
          commission_percent: number | null
          cover_url: string | null
          created_at: string
          description: string | null
          gallery_urls: string[]
          holiday_until: string | null
          id: string
          instant_approval: boolean
          is_on_holiday: boolean
          is_vip: boolean
          lat: number | null
          lng: number | null
          logo_url: string | null
          loyalty_enabled: boolean
          loyalty_rate: number
          name: string
          opening_hours: Json
          owner_id: string
          phone: string | null
          rating: number
          rejection_reason: string | null
          reviews_count: number
          show_service_duration: boolean
          show_service_prices: boolean
          show_service_workers: boolean
          slug: string | null
          status: Database["public"]["Enums"]["business_status"]
          subcategory: string | null
          trust_score: number
          updated_at: string
          verification: string | null
          verified: boolean
          verified_tier: string | null
        }
        Insert: {
          address?: string | null
          amenities?: Json
          badges?: string[]
          cancellation_window_hours?: number
          category: string
          city: string
          commission_percent?: number | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          gallery_urls?: string[]
          holiday_until?: string | null
          id?: string
          instant_approval?: boolean
          is_on_holiday?: boolean
          is_vip?: boolean
          lat?: number | null
          lng?: number | null
          logo_url?: string | null
          loyalty_enabled?: boolean
          loyalty_rate?: number
          name: string
          opening_hours?: Json
          owner_id: string
          phone?: string | null
          rating?: number
          rejection_reason?: string | null
          reviews_count?: number
          show_service_duration?: boolean
          show_service_prices?: boolean
          show_service_workers?: boolean
          slug?: string | null
          status?: Database["public"]["Enums"]["business_status"]
          subcategory?: string | null
          trust_score?: number
          updated_at?: string
          verification?: string | null
          verified?: boolean
          verified_tier?: string | null
        }
        Update: {
          address?: string | null
          amenities?: Json
          badges?: string[]
          cancellation_window_hours?: number
          category?: string
          city?: string
          commission_percent?: number | null
          cover_url?: string | null
          created_at?: string
          description?: string | null
          gallery_urls?: string[]
          holiday_until?: string | null
          id?: string
          instant_approval?: boolean
          is_on_holiday?: boolean
          is_vip?: boolean
          lat?: number | null
          lng?: number | null
          logo_url?: string | null
          loyalty_enabled?: boolean
          loyalty_rate?: number
          name?: string
          opening_hours?: Json
          owner_id?: string
          phone?: string | null
          rating?: number
          rejection_reason?: string | null
          reviews_count?: number
          show_service_duration?: boolean
          show_service_prices?: boolean
          show_service_workers?: boolean
          slug?: string | null
          status?: Database["public"]["Enums"]["business_status"]
          subcategory?: string | null
          trust_score?: number
          updated_at?: string
          verification?: string | null
          verified?: boolean
          verified_tier?: string | null
        }
        Relationships: []
      }
      cities: {
        Row: {
          country: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
        }
        Insert: {
          country?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          country?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: []
      }
      conversations: {
        Row: {
          business_id: string
          created_at: string
          customer_id: string
          id: string
          last_message_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          customer_id: string
          id?: string
          last_message_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          customer_id?: string
          id?: string
          last_message_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "conversations_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_notes: {
        Row: {
          business_id: string
          created_at: string
          created_by: string | null
          customer_id: string
          id: string
          is_problematic: boolean
          is_silent_blocked: boolean
          is_vip: boolean
          note: string | null
          tags: string[]
          updated_at: string
        }
        Insert: {
          business_id: string
          created_at?: string
          created_by?: string | null
          customer_id: string
          id?: string
          is_problematic?: boolean
          is_silent_blocked?: boolean
          is_vip?: boolean
          note?: string | null
          tags?: string[]
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          created_by?: string | null
          customer_id?: string
          id?: string
          is_problematic?: boolean
          is_silent_blocked?: boolean
          is_vip?: boolean
          note?: string | null
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      fraud_flags: {
        Row: {
          created_at: string
          flagged_by: string | null
          id: string
          notes: string | null
          reason: string
          resolved_at: string | null
          resolved_by: string | null
          severity: string
          status: string
          subject_id: string
          subject_type: string
        }
        Insert: {
          created_at?: string
          flagged_by?: string | null
          id?: string
          notes?: string | null
          reason: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          status?: string
          subject_id: string
          subject_type: string
        }
        Update: {
          created_at?: string
          flagged_by?: string | null
          id?: string
          notes?: string | null
          reason?: string
          resolved_at?: string | null
          resolved_by?: string | null
          severity?: string
          status?: string
          subject_id?: string
          subject_type?: string
        }
        Relationships: []
      }
      loyalty_accounts: {
        Row: {
          created_at: string
          id: string
          lifetime_points: number
          points_balance: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          lifetime_points?: number
          points_balance?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          lifetime_points?: number
          points_balance?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      loyalty_transactions: {
        Row: {
          booking_id: string | null
          business_id: string | null
          created_at: string
          description: string | null
          id: string
          points: number
          type: string
          user_id: string
        }
        Insert: {
          booking_id?: string | null
          business_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          points: number
          type?: string
          user_id: string
        }
        Update: {
          booking_id?: string | null
          business_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          points?: number
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: string
          read_at: string | null
          sender_id: string
        }
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: string
          read_at?: string | null
          sender_id: string
        }
        Update: {
          content?: string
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
        ]
      }
      notification_preferences: {
        Row: {
          bookings: boolean
          created_at: string
          email_enabled: boolean
          in_app_enabled: boolean
          loyalty: boolean
          marketing: boolean
          messages: boolean
          push_enabled: boolean
          quiet_hours_end: string | null
          quiet_hours_start: string | null
          reviews: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          bookings?: boolean
          created_at?: string
          email_enabled?: boolean
          in_app_enabled?: boolean
          loyalty?: boolean
          marketing?: boolean
          messages?: boolean
          push_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          reviews?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          bookings?: boolean
          created_at?: string
          email_enabled?: boolean
          in_app_enabled?: boolean
          loyalty?: boolean
          marketing?: boolean
          messages?: boolean
          push_enabled?: boolean
          quiet_hours_end?: string | null
          quiet_hours_start?: string | null
          reviews?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_templates: {
        Row: {
          body: string
          channel: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          slug: string
          subject: string | null
          updated_at: string
          updated_by: string | null
          variables: Json
        }
        Insert: {
          body: string
          channel?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          slug: string
          subject?: string | null
          updated_at?: string
          updated_by?: string | null
          variables?: Json
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          subject?: string | null
          updated_at?: string
          updated_by?: string | null
          variables?: Json
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          link: string | null
          message: string
          metadata: Json | null
          read: boolean
          title: string
          type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          link?: string | null
          message: string
          metadata?: Json | null
          read?: boolean
          title: string
          type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          link?: string | null
          message?: string
          metadata?: Json | null
          read?: boolean
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          description: string | null
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: Json
        }
        Insert: {
          description?: string | null
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Update: {
          description?: string | null
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: Json
        }
        Relationships: []
      }
      profiles: {
        Row: {
          account_type: string
          avatar_url: string | null
          city: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          language: string
          phone: string | null
          banned_until: string | null
          email_confirmed_at: string | null
          referral_code: string | null
          theme: string
          trust_score: number
          updated_at: string
          username: string | null
          verification: string | null
          vip_tier: Database["public"]["Enums"]["vip_tier"]
        }
        Insert: {
          account_type?: string
          avatar_url?: string | null
          city?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          language?: string
          phone?: string | null
          banned_until?: string | null
          email_confirmed_at?: string | null
          referral_code?: string | null
          theme?: string
          trust_score?: number
          updated_at?: string
          username?: string | null
          verification?: string | null
          vip_tier?: Database["public"]["Enums"]["vip_tier"]
        }
        Update: {
          account_type?: string
          avatar_url?: string | null
          city?: string | null
          email?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          language?: string
          phone?: string | null
          banned_until?: string | null
          email_confirmed_at?: string | null
          referral_code?: string | null
          theme?: string
          trust_score?: number
          updated_at?: string
          username?: string | null
          verification?: string | null
          vip_tier?: Database["public"]["Enums"]["vip_tier"]
        }
        Relationships: []
      }
      promotions: {
        Row: {
          business_id: string | null
          created_at: string
          created_by: string
          description: string | null
          discount_percent: number
          ends_at: string
          id: string
          image_url: string | null
          is_active: boolean
          starts_at: string
          title: string
          updated_at: string
        }
        Insert: {
          business_id?: string | null
          created_at?: string
          created_by: string
          description?: string | null
          discount_percent?: number
          ends_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          starts_at?: string
          title: string
          updated_at?: string
        }
        Update: {
          business_id?: string | null
          created_at?: string
          created_by?: string
          description?: string | null
          discount_percent?: number
          ends_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "promotions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          id: string
          business_id: string
          created_by: string
          assigned_user_id: string | null
          code: string
          title: string | null
          description: string | null
          coupon_type: string
          value: number
          max_uses: number
          used_count: number
          barcode_data: string | null
          starts_at: string | null
          ends_at: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          business_id: string
          created_by: string
          assigned_user_id?: string | null
          code: string
          title?: string | null
          description?: string | null
          coupon_type?: string
          value?: number
          max_uses?: number
          used_count?: number
          barcode_data?: string | null
          starts_at?: string | null
          ends_at?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          id?: string
        }
        Update: {
          business_id?: string
          created_by?: string
          assigned_user_id?: string | null
          code?: string
          title?: string | null
          description?: string | null
          coupon_type?: string
          value?: number
          max_uses?: number
          used_count?: number
          barcode_data?: string | null
          starts_at?: string | null
          ends_at?: string | null
          is_active?: boolean
          created_at?: string
          updated_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupons_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      coupon_redemptions: {
        Row: {
          id: string
          coupon_id: string
          user_id: string | null
          business_id: string
          redeemed_by: string
          status: string
          note: string | null
          redeemed_at: string
        }
        Insert: {
          coupon_id: string
          user_id?: string | null
          business_id: string
          redeemed_by: string
          status: string
          note?: string | null
          redeemed_at?: string
          id?: string
        }
        Update: {
          coupon_id?: string
          user_id?: string | null
          business_id?: string
          redeemed_by?: string
          status?: string
          note?: string | null
          redeemed_at?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coupon_redemptions_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
        push_subscriptions: {
          Row: {
            auth: string
            created_at: string
            endpoint: string
            id: string
            p256dh: string
            user_agent: string | null
            user_id: string
          }
          Insert: {
            auth: string
            created_at?: string
            endpoint: string
            id?: string
            p256dh: string
            user_agent?: string | null
            user_id: string
          }
          Update: {
            auth?: string
            created_at?: string
            endpoint?: string
            id?: string
            p256dh?: string
            user_agent?: string | null
            user_id?: string
          }
          Relationships: []
        }
      reactivation_campaigns: {
        Row: {
          business_id: string
          channel: string
          conversion_count: number
          created_at: string
          created_by: string | null
          discount_percent: number
          id: string
          message: string
          name: string
          recipients_count: number
          sent_at: string | null
          status: string
          target_segment: string
        }
        Insert: {
          business_id: string
          channel?: string
          conversion_count?: number
          created_at?: string
          created_by?: string | null
          discount_percent?: number
          id?: string
          message: string
          name: string
          recipients_count?: number
          sent_at?: string | null
          status?: string
          target_segment?: string
        }
        Update: {
          business_id?: string
          channel?: string
          conversion_count?: number
          created_at?: string
          created_by?: string | null
          discount_percent?: number
          id?: string
          message?: string
          name?: string
          recipients_count?: number
          sent_at?: string | null
          status?: string
          target_segment?: string
        }
        Relationships: []
      }
      referrals: {
        Row: {
          code_used: string
          created_at: string
          id: string
          referred_id: string
          referrer_id: string
          reward_points: number
          rewarded_at: string | null
          status: string
        }
        Insert: {
          code_used: string
          created_at?: string
          id?: string
          referred_id: string
          referrer_id: string
          reward_points?: number
          rewarded_at?: string | null
          status?: string
        }
        Update: {
          code_used?: string
          created_at?: string
          id?: string
          referred_id?: string
          referrer_id?: string
          reward_points?: number
          rewarded_at?: string | null
          status?: string
        }
        Relationships: []
      }
      reviews: {
        Row: {
          business_id: string
          comment: string | null
          created_at: string
          id: string
          is_hidden: boolean
          status: string | null
          admin_response: string | null
          responded_at: string | null
          owner_response: string | null
          owner_response_at: string | null
          photos: string[]
          rating: number
          user_id: string
        }
        Insert: {
          business_id: string
          comment?: string | null
          created_at?: string
          id?: string
          is_hidden?: boolean
          status?: string | null
          admin_response?: string | null
          responded_at?: string | null
          owner_response?: string | null
          owner_response_at?: string | null
          photos?: string[]
          rating: number
          user_id: string
        }
        Update: {
          business_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          is_hidden?: boolean
          status?: string | null
          admin_response?: string | null
          responded_at?: string | null
          owner_response?: string | null
          owner_response_at?: string | null
          photos?: string[]
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      service_staff: {
        Row: {
          created_at: string
          id: string
          service_id: string
          staff_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          service_id: string
          staff_id: string
        }
        Update: {
          created_at?: string
          id?: string
          service_id?: string
          staff_id?: string
        }
        Relationships: []
      }
      services: {
        Row: {
          business_id: string
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          is_active: boolean
          name: string
          price: number
        }
        Insert: {
          business_id: string
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean
          name: string
          price?: number
        }
        Update: {
          business_id?: string
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean
          name?: string
          price?: number
        }
        Relationships: [
          {
            foreignKeyName: "services_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          avatar_url: string | null
          bio: string | null
          branch_id: string | null
          business_id: string
          created_at: string
          email: string | null
          full_name: string
          id: string
          is_active: boolean
          phone: string | null
          rating: number
          role: string
          updated_at: string
          user_id: string | null
          working_hours: Json
        }
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          branch_id?: string | null
          business_id: string
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          is_active?: boolean
          phone?: string | null
          rating?: number
          role?: string
          updated_at?: string
          user_id?: string | null
          working_hours?: Json
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          branch_id?: string | null
          business_id?: string
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          is_active?: boolean
          phone?: string | null
          rating?: number
          role?: string
          updated_at?: string
          user_id?: string | null
          working_hours?: Json
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          created_at: string
          description: string | null
          features: Json
          id: string
          is_active: boolean
          name: string
          price_monthly: number
          price_yearly: number
          slug: string
          sort_order: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          features?: Json
          id?: string
          is_active?: boolean
          name: string
          price_monthly?: number
          price_yearly?: number
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          features?: Json
          id?: string
          is_active?: boolean
          name?: string
          price_monthly?: number
          price_yearly?: number
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          admin_response: string | null
          category: string
          created_at: string
          id: string
          message: string
          priority: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        Insert: {
          admin_response?: string | null
          category?: string
          created_at?: string
          id?: string
          message: string
          priority?: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_response?: string | null
          category?: string
          created_at?: string
          id?: string
          message?: string
          priority?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_favorites: {
        Row: {
          business_id: string
          created_at: string
          id: string
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_favorites_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      waitlist: {
        Row: {
          business_id: string
          created_at: string
          id: string
          notes: string | null
          notified_at: string | null
          preferred_date: string
          preferred_time_from: string | null
          preferred_time_to: string | null
          service_id: string | null
          staff_id: string | null
          status: string
          user_id: string
        }
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          notes?: string | null
          notified_at?: string | null
          preferred_date: string
          preferred_time_from?: string | null
          preferred_time_to?: string | null
          service_id?: string | null
          staff_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          notes?: string | null
          notified_at?: string | null
          preferred_date?: string
          preferred_time_from?: string | null
          preferred_time_to?: string | null
          service_id?: string | null
          staff_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          reference_id: string | null
          type: string
          user_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          reference_id?: string | null
          type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          reference_id?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      wallets: {
        Row: {
          balance: number
          currency: string
          is_frozen: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          currency?: string
          is_frozen?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          currency?: string
          is_frozen?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      zones: {
        Row: {
          city_id: string
          created_at: string
          id: string
          is_active: boolean
          name: string
        }
        Insert: {
          city_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
        }
        Update: {
          city_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "zones_city_id_fkey"
            columns: ["city_id"]
            isOneToOne: false
            referencedRelation: "cities"
            referencedColumns: ["id"]
          },
        ]
      }
      [key: string]: {
        Row: any
        Insert: any
        Update: any
        Relationships: any[]
      }
    }
    Views: {
      [key: string]: any
    }
    Functions: {
      auth_email_exists: { Args: { _email: string }; Returns: boolean }
      email_for_username: { Args: { _username: string }; Returns: string }
      generate_referral_code: { Args: never; Returns: string }
      global_search: {
        Args: { max_results?: number; q: string }
        Returns: {
          business_id: string
          id: string
          image_url: string
          kind: string
          similarity: number
          subtitle: string
          title: string
        }[]
      }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_business_access: {
        Args: { _business_id: string; _permission?: string; _user_id: string }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_staff_of_business: {
        Args: { _business_id?: string; _user_id: string }
        Returns: boolean
      }
      should_notify: {
        Args: { _category: string; _user_id: string }
        Returns: boolean
      }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      suggest_vip_users: {
        Args: never
        Returns: {
          cancelled_bookings: number
          completed_bookings: number
          full_name: string
          trust_score: number
          user_id: string
        }[]
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "moderator"
        | "business_owner"
        | "user"
        | "vip_user"
        | "business_staff"
      booking_status:
        | "pending"
        | "approved"
        | "rejected"
        | "completed"
        | "cancelled"
        | "no_show"
        | "rescheduled"
      business_status: "pending" | "approved" | "suspended" | "rejected"
      vip_tier: "none" | "silver" | "gold" | "platinum"
    }
    CompositeTypes: {
      [key: string]: any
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
      app_role: [
        "admin",
        "moderator",
        "business_owner",
        "user",
        "vip_user",
        "business_staff",
      ],
      booking_status: [
        "pending",
        "approved",
        "rejected",
        "completed",
        "cancelled",
        "no_show",
        "rescheduled",
      ],
      business_status: ["pending", "approved", "suspended", "rejected"],
      vip_tier: ["none", "silver", "gold", "platinum"],
    },
  },
} as const
