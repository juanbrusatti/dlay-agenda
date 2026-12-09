export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      agenda_blocks: {
        Row: {
          branch_id: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          reason: string | null
          staff_id: string | null
          starts_at: string
          tenant_id: string
        }
        Insert: {
          branch_id: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          reason?: string | null
          staff_id?: string | null
          starts_at: string
          tenant_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          reason?: string | null
          staff_id?: string | null
          starts_at?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "agenda_blocks_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_blocks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_blocks_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agenda_blocks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_services: {
        Row: {
          appointment_id: string
          buffer_minutes: number
          duration_minutes: number
          id: string
          position: number
          price_cents: number | null
          service_id: string
          tenant_id: string
        }
        Insert: {
          appointment_id: string
          buffer_minutes?: number
          duration_minutes: number
          id?: string
          position?: number
          price_cents?: number | null
          service_id: string
          tenant_id: string
        }
        Update: {
          appointment_id?: string
          buffer_minutes?: number
          duration_minutes?: number
          id?: string
          position?: number
          price_cents?: number | null
          service_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointment_services_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_services_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_services_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      appointment_status_history: {
        Row: {
          appointment_id: string
          by_client: boolean
          changed_by: string | null
          created_at: string
          from_status: Database["public"]["Enums"]["appointment_status"] | null
          id: string
          reason: string | null
          tenant_id: string
          to_status: Database["public"]["Enums"]["appointment_status"]
        }
        Insert: {
          appointment_id: string
          by_client?: boolean
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["appointment_status"] | null
          id?: string
          reason?: string | null
          tenant_id: string
          to_status: Database["public"]["Enums"]["appointment_status"]
        }
        Update: {
          appointment_id?: string
          by_client?: boolean
          changed_by?: string | null
          created_at?: string
          from_status?: Database["public"]["Enums"]["appointment_status"] | null
          id?: string
          reason?: string | null
          tenant_id?: string
          to_status?: Database["public"]["Enums"]["appointment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "appointment_status_history_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_status_history_changed_by_fkey"
            columns: ["changed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointment_status_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      appointments: {
        Row: {
          blocks_until: string
          branch_id: string
          cancel_reason: string | null
          cancelled_at: string | null
          client_id: string
          created_at: string
          created_by: string | null
          ends_at: string
          id: string
          manage_token: string
          moved_at: string | null
          moved_count: number
          notes: string | null
          original_starts_at: string | null
          price_cents: number
          rescheduled_count: number
          source: Database["public"]["Enums"]["appointment_source"]
          staff_id: string | null
          starts_at: string
          status: Database["public"]["Enums"]["appointment_status"]
          tenant_id: string
          updated_at: string
        }
        Insert: {
          blocks_until: string
          branch_id: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          client_id: string
          created_at?: string
          created_by?: string | null
          ends_at: string
          id?: string
          manage_token?: string
          moved_at?: string | null
          moved_count?: number
          notes?: string | null
          original_starts_at?: string | null
          price_cents?: number
          rescheduled_count?: number
          source?: Database["public"]["Enums"]["appointment_source"]
          staff_id?: string | null
          starts_at: string
          status?: Database["public"]["Enums"]["appointment_status"]
          tenant_id: string
          updated_at?: string
        }
        Update: {
          blocks_until?: string
          branch_id?: string
          cancel_reason?: string | null
          cancelled_at?: string | null
          client_id?: string
          created_at?: string
          created_by?: string | null
          ends_at?: string
          id?: string
          manage_token?: string
          moved_at?: string | null
          moved_count?: number
          notes?: string | null
          original_starts_at?: string | null
          price_cents?: number
          rescheduled_count?: number
          source?: Database["public"]["Enums"]["appointment_source"]
          staff_id?: string | null
          starts_at?: string
          status?: Database["public"]["Enums"]["appointment_status"]
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "appointments_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "appointments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor_id: string | null
          after: Json | null
          before: Json | null
          created_at: string
          entity: string
          entity_id: string
          id: number
          tenant_id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity: string
          entity_id: string
          id?: never
          tenant_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          after?: Json | null
          before?: Json | null
          created_at?: string
          entity?: string
          entity_id?: string
          id?: never
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_log_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      baileys_auth: {
        Row: {
          key: string
          tenant_id: string
          value: Json
        }
        Insert: {
          key: string
          tenant_id: string
          value: Json
        }
        Update: {
          key?: string
          tenant_id?: string
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "baileys_auth_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      baileys_sessions: {
        Row: {
          created_at: string
          error_message: string | null
          last_connected_at: string | null
          last_message_sent_at: string | null
          linked_at: string | null
          phone_number: string | null
          qr_code: string | null
          status: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          last_connected_at?: string | null
          last_message_sent_at?: string | null
          linked_at?: string | null
          phone_number?: string | null
          qr_code?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          last_connected_at?: string | null
          last_message_sent_at?: string | null
          linked_at?: string | null
          phone_number?: string | null
          qr_code?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "baileys_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_amounts: {
        Row: {
          amount_cents: number
          created_at: string
          note: string | null
          period: string
          tenant_id: string
        }
        Insert: {
          amount_cents: number
          created_at?: string
          note?: string | null
          period: string
          tenant_id: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          note?: string | null
          period?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_amounts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_links: {
        Row: {
          amount_cents: number
          created_at: string
          period: string
          preference_id: string
          tenant_id: string
          url: string
        }
        Insert: {
          amount_cents?: number
          created_at?: string
          period: string
          preference_id: string
          tenant_id: string
          url: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          period?: string
          preference_id?: string
          tenant_id?: string
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_links_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_nudges: {
        Row: {
          dismissed_at: string | null
          last_at: string
          period: string
          tenant_id: string
          times: number
        }
        Insert: {
          dismissed_at?: string | null
          last_at?: string
          period: string
          tenant_id: string
          times?: number
        }
        Update: {
          dismissed_at?: string | null
          last_at?: string
          period?: string
          tenant_id?: string
          times?: number
        }
        Relationships: [
          {
            foreignKeyName: "billing_nudges_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_payments: {
        Row: {
          amount_cents: number
          appointments: number
          base_cents: number
          commission_bps: number
          created_by: string | null
          id: string
          mode: string
          note: string | null
          paid_at: string
          payment_id: string | null
          period: string
          source: string
          tenant_id: string
        }
        Insert: {
          amount_cents: number
          appointments: number
          base_cents?: number
          commission_bps?: number
          created_by?: string | null
          id?: string
          mode?: string
          note?: string | null
          paid_at?: string
          payment_id?: string | null
          period: string
          source?: string
          tenant_id: string
        }
        Update: {
          amount_cents?: number
          appointments?: number
          base_cents?: number
          commission_bps?: number
          created_by?: string | null
          id?: string
          mode?: string
          note?: string | null
          paid_at?: string
          payment_id?: string | null
          period?: string
          source?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      billing_settings: {
        Row: {
          commission_bps: number
          fixed_cents: number
          mode: string
          paid_until: string | null
          plan: string
          sus_link_amount: number | null
          sus_link_cycle: string | null
          sus_link_preference: string | null
          sus_link_url: string | null
          suspendida_por_pago: boolean
          tenant_id: string
          trial_ends_at: string | null
          updated_at: string
        }
        Insert: {
          commission_bps?: number
          fixed_cents?: number
          mode?: string
          paid_until?: string | null
          plan?: string
          sus_link_amount?: number | null
          sus_link_cycle?: string | null
          sus_link_preference?: string | null
          sus_link_url?: string | null
          suspendida_por_pago?: boolean
          tenant_id: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Update: {
          commission_bps?: number
          fixed_cents?: number
          mode?: string
          paid_until?: string | null
          plan?: string
          sus_link_amount?: number | null
          sus_link_cycle?: string | null
          sus_link_preference?: string | null
          sus_link_url?: string | null
          suspendida_por_pago?: boolean
          tenant_id?: string
          trial_ends_at?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "billing_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      booking_settings: {
        Row: {
          address_note: string | null
          cancel_min_hours: number
          contact_phone: string | null
          created_at: string
          enabled: boolean
          link_cancel: boolean
          link_confirm: boolean
          link_reschedule: boolean
          max_days_ahead: number
          max_new_clients_per_hour: number
          max_open_per_client: number
          max_reschedules: number
          min_advance_hours: number
          self_manage: boolean
          show_prices: boolean
          slot_minutes: number
          tenant_id: string
          updated_at: string
          welcome_text: string | null
        }
        Insert: {
          address_note?: string | null
          cancel_min_hours?: number
          contact_phone?: string | null
          created_at?: string
          enabled?: boolean
          link_cancel?: boolean
          link_confirm?: boolean
          link_reschedule?: boolean
          max_days_ahead?: number
          max_new_clients_per_hour?: number
          max_open_per_client?: number
          max_reschedules?: number
          min_advance_hours?: number
          self_manage?: boolean
          show_prices?: boolean
          slot_minutes?: number
          tenant_id: string
          updated_at?: string
          welcome_text?: string | null
        }
        Update: {
          address_note?: string | null
          cancel_min_hours?: number
          contact_phone?: string | null
          created_at?: string
          enabled?: boolean
          link_cancel?: boolean
          link_confirm?: boolean
          link_reschedule?: boolean
          max_days_ahead?: number
          max_new_clients_per_hour?: number
          max_open_per_client?: number
          max_reschedules?: number
          min_advance_hours?: number
          self_manage?: boolean
          show_prices?: boolean
          slot_minutes?: number
          tenant_id?: string
          updated_at?: string
          welcome_text?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "booking_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          created_at: string
          id: string
          is_default: boolean
          name: string
          phone: string | null
          tenant_id: string
          timezone: string | null
          updated_at: string
        }
        Insert: {
          address?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          phone?: string | null
          tenant_id: string
          timezone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          phone?: string | null
          tenant_id?: string
          timezone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      business_hours: {
        Row: {
          branch_id: string
          closes_at: string
          created_at: string
          id: string
          opens_at: string
          tenant_id: string
          weekday: number
        }
        Insert: {
          branch_id: string
          closes_at: string
          created_at?: string
          id?: string
          opens_at: string
          tenant_id: string
          weekday: number
        }
        Update: {
          branch_id?: string
          closes_at?: string
          created_at?: string
          id?: string
          opens_at?: string
          tenant_id?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "business_hours_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "business_hours_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_movements: {
        Row: {
          amount_cents: number
          appointment_id: string | null
          branch_id: string
          client_id: string | null
          concept: string
          created_at: string
          created_by: string | null
          id: string
          kind: Database["public"]["Enums"]["movement_kind"]
          method: Database["public"]["Enums"]["payment_method"]
          reverses_id: string | null
          session_id: string | null
          tenant_id: string
        }
        Insert: {
          amount_cents: number
          appointment_id?: string | null
          branch_id: string
          client_id?: string | null
          concept: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database["public"]["Enums"]["movement_kind"]
          method?: Database["public"]["Enums"]["payment_method"]
          reverses_id?: string | null
          session_id?: string | null
          tenant_id: string
        }
        Update: {
          amount_cents?: number
          appointment_id?: string | null
          branch_id?: string
          client_id?: string | null
          concept?: string
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["movement_kind"]
          method?: Database["public"]["Enums"]["payment_method"]
          reverses_id?: string | null
          session_id?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_movements_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_reverses_id_fkey"
            columns: ["reverses_id"]
            isOneToOne: false
            referencedRelation: "cash_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "cash_sessions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_movements_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_sessions: {
        Row: {
          branch_id: string
          closed_at: string | null
          closed_by: string | null
          counted_cents: number | null
          difference_cents: number | null
          expected_cents: number | null
          id: string
          notes: string | null
          opened_at: string
          opened_by: string | null
          opening_cents: number
          tenant_id: string
        }
        Insert: {
          branch_id: string
          closed_at?: string | null
          closed_by?: string | null
          counted_cents?: number | null
          difference_cents?: number | null
          expected_cents?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          opened_by?: string | null
          opening_cents?: number
          tenant_id: string
        }
        Update: {
          branch_id?: string
          closed_at?: string | null
          closed_by?: string | null
          counted_cents?: number | null
          difference_cents?: number | null
          expected_cents?: number | null
          id?: string
          notes?: string | null
          opened_at?: string
          opened_by?: string | null
          opening_cents?: number
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_sessions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_sessions_closed_by_fkey"
            columns: ["closed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_sessions_opened_by_fkey"
            columns: ["opened_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clics_portada: {
        Row: {
          boton: string
          clics: number
          dia: string
        }
        Insert: {
          boton: string
          clics?: number
          dia: string
        }
        Update: {
          boton?: string
          clics?: number
          dia?: string
        }
        Relationships: []
      }
      client_notes: {
        Row: {
          author_id: string | null
          body: string
          client_id: string
          created_at: string
          id: string
          tenant_id: string
        }
        Insert: {
          author_id?: string | null
          body: string
          client_id: string
          created_at?: string
          id?: string
          tenant_id: string
        }
        Update: {
          author_id?: string | null
          body?: string
          client_id?: string
          created_at?: string
          id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_notes_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_notes_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_notes_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      client_tag_assignments: {
        Row: {
          client_id: string
          created_at: string
          tag_id: string
          tenant_id: string
        }
        Insert: {
          client_id: string
          created_at?: string
          tag_id: string
          tenant_id: string
        }
        Update: {
          client_id?: string
          created_at?: string
          tag_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_tag_assignments_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_tag_assignments_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "client_tags"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "client_tag_assignments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      client_tags: {
        Row: {
          created_at: string
          id: string
          name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "client_tags_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      clients: {
        Row: {
          alert: string | null
          birthdate: string | null
          channel_decided_at: string | null
          channel_decided_by: string | null
          channel_mode: Database["public"]["Enums"]["channel_mode"]
          created_at: string
          document_id: string | null
          email: string | null
          first_name: string
          id: string
          is_active: boolean
          last_name: string | null
          legacy_last_visit_on: string | null
          legacy_source: string | null
          legacy_total_cents: number | null
          legacy_visits_count: number | null
          phone_e164: string | null
          phone_raw: string | null
          search_text: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          alert?: string | null
          birthdate?: string | null
          channel_decided_at?: string | null
          channel_decided_by?: string | null
          channel_mode?: Database["public"]["Enums"]["channel_mode"]
          created_at?: string
          document_id?: string | null
          email?: string | null
          first_name: string
          id?: string
          is_active?: boolean
          last_name?: string | null
          legacy_last_visit_on?: string | null
          legacy_source?: string | null
          legacy_total_cents?: number | null
          legacy_visits_count?: number | null
          phone_e164?: string | null
          phone_raw?: string | null
          search_text?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          alert?: string | null
          birthdate?: string | null
          channel_decided_at?: string | null
          channel_decided_by?: string | null
          channel_mode?: Database["public"]["Enums"]["channel_mode"]
          created_at?: string
          document_id?: string | null
          email?: string | null
          first_name?: string
          id?: string
          is_active?: boolean
          last_name?: string | null
          legacy_last_visit_on?: string | null
          legacy_source?: string | null
          legacy_total_cents?: number | null
          legacy_visits_count?: number | null
          phone_e164?: string | null
          phone_raw?: string | null
          search_text?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "clients_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      google_calendar: {
        Row: {
          calendar_id: string | null
          connected_at: string
          connected_by: string | null
          error_message: string | null
          google_email: string | null
          refresh_token: string
          status: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          calendar_id?: string | null
          connected_at?: string
          connected_by?: string | null
          error_message?: string | null
          google_email?: string | null
          refresh_token: string
          status?: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          calendar_id?: string | null
          connected_at?: string
          connected_by?: string | null
          error_message?: string | null
          google_email?: string | null
          refresh_token?: string
          status?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_calendar_connected_by_fkey"
            columns: ["connected_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "google_calendar_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      google_calendar_sync: {
        Row: {
          appointment_id: string
          attempts: number
          claimed_at: string | null
          claimed_until: string | null
          last_error: string | null
          next_try_at: string
          queued_at: string
          tenant_id: string
        }
        Insert: {
          appointment_id: string
          attempts?: number
          claimed_at?: string | null
          claimed_until?: string | null
          last_error?: string | null
          next_try_at?: string
          queued_at?: string
          tenant_id: string
        }
        Update: {
          appointment_id?: string
          attempts?: number
          claimed_at?: string | null
          claimed_until?: string | null
          last_error?: string | null
          next_try_at?: string
          queued_at?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "google_calendar_sync_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: true
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "google_calendar_sync_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      invitations: {
        Row: {
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          label: string | null
          role: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          token: string
          used_at: string | null
          used_by: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          label?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id: string
          token?: string
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          label?: string | null
          role?: Database["public"]["Enums"]["app_role"]
          tenant_id?: string
          token?: string
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "invitations_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      memberships: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          status: Database["public"]["Enums"]["membership_status"]
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          status?: Database["public"]["Enums"]["membership_status"]
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "memberships_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      message_jobs: {
        Row: {
          appointment_id: string | null
          attempts: number
          channel: Database["public"]["Enums"]["message_channel"] | null
          client_id: string
          cost_cents: number
          created_at: string
          dedupe_key: string
          delivered_at: string | null
          id: string
          last_error: string | null
          provider_message_id: string | null
          read_at: string | null
          rendered_body: string | null
          rendered_subject: string | null
          rule_id: string | null
          scheduled_for: string
          sent_at: string | null
          skip_reason: string | null
          status: Database["public"]["Enums"]["job_status"]
          template_id: string | null
          tenant_id: string
          updated_at: string
          was_test: boolean
        }
        Insert: {
          appointment_id?: string | null
          attempts?: number
          channel?: Database["public"]["Enums"]["message_channel"] | null
          client_id: string
          cost_cents?: number
          created_at?: string
          dedupe_key: string
          delivered_at?: string | null
          id?: string
          last_error?: string | null
          provider_message_id?: string | null
          read_at?: string | null
          rendered_body?: string | null
          rendered_subject?: string | null
          rule_id?: string | null
          scheduled_for: string
          sent_at?: string | null
          skip_reason?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          template_id?: string | null
          tenant_id: string
          updated_at?: string
          was_test?: boolean
        }
        Update: {
          appointment_id?: string | null
          attempts?: number
          channel?: Database["public"]["Enums"]["message_channel"] | null
          client_id?: string
          cost_cents?: number
          created_at?: string
          dedupe_key?: string
          delivered_at?: string | null
          id?: string
          last_error?: string | null
          provider_message_id?: string | null
          read_at?: string | null
          rendered_body?: string | null
          rendered_subject?: string | null
          rule_id?: string | null
          scheduled_for?: string
          sent_at?: string | null
          skip_reason?: string | null
          status?: Database["public"]["Enums"]["job_status"]
          template_id?: string | null
          tenant_id?: string
          updated_at?: string
          was_test?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "message_jobs_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_jobs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_jobs_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "reminder_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_jobs_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "message_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "message_jobs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      message_templates: {
        Row: {
          body: string
          category: Database["public"]["Enums"]["message_category"]
          channel: Database["public"]["Enums"]["message_channel"]
          created_at: string
          id: string
          is_active: boolean
          name: string
          provider_language: string | null
          provider_name: string | null
          provider_status: string
          quick_replies: string[]
          subject: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          body: string
          category?: Database["public"]["Enums"]["message_category"]
          channel: Database["public"]["Enums"]["message_channel"]
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          provider_language?: string | null
          provider_name?: string | null
          provider_status?: string
          quick_replies?: string[]
          subject?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          category?: Database["public"]["Enums"]["message_category"]
          channel?: Database["public"]["Enums"]["message_channel"]
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          provider_language?: string | null
          provider_name?: string | null
          provider_status?: string
          quick_replies?: string[]
          subject?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      messaging_settings: {
        Row: {
          created_at: string
          email_enabled: boolean
          max_per_client_per_day: number
          max_per_client_per_week: number
          monthly_budget_cents: number | null
          paused_reason: string | null
          quiet_end: string
          quiet_start: string
          sending_enabled: boolean
          tenant_id: string
          test_mode: boolean
          updated_at: string
          whatsapp_marketing_cents: number
          whatsapp_utility_cents: number
        }
        Insert: {
          created_at?: string
          email_enabled?: boolean
          max_per_client_per_day?: number
          max_per_client_per_week?: number
          monthly_budget_cents?: number | null
          paused_reason?: string | null
          quiet_end?: string
          quiet_start?: string
          sending_enabled?: boolean
          tenant_id: string
          test_mode?: boolean
          updated_at?: string
          whatsapp_marketing_cents?: number
          whatsapp_utility_cents?: number
        }
        Update: {
          created_at?: string
          email_enabled?: boolean
          max_per_client_per_day?: number
          max_per_client_per_week?: number
          monthly_budget_cents?: number | null
          paused_reason?: string | null
          quiet_end?: string
          quiet_start?: string
          sending_enabled?: boolean
          tenant_id?: string
          test_mode?: boolean
          updated_at?: string
          whatsapp_marketing_cents?: number
          whatsapp_utility_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "messaging_settings_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      opt_outs: {
        Row: {
          channel: Database["public"]["Enums"]["message_channel"] | null
          client_id: string
          created_at: string
          reason: string | null
          tenant_id: string
        }
        Insert: {
          channel?: Database["public"]["Enums"]["message_channel"] | null
          client_id: string
          created_at?: string
          reason?: string | null
          tenant_id: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["message_channel"] | null
          client_id?: string
          created_at?: string
          reason?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "opt_outs_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "opt_outs_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      platform_admins: {
        Row: {
          created_at: string
          note: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          note?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          note?: string | null
          user_id?: string
        }
        Relationships: []
      }
      platform_settings: {
        Row: {
          key: string
          updated_at: string
          value: string
        }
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
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          full_name: string | null
          guide_seen_at: string | null
          id: string
          novedades_vistas: string | null
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          guide_seen_at?: string | null
          id: string
          novedades_vistas?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          full_name?: string | null
          guide_seen_at?: string | null
          id?: string
          novedades_vistas?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          client_id: string | null
          created_at: string
          endpoint: string
          failures: number
          id: string
          last_used_at: string | null
          p256dh: string
          tenant_id: string
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          auth: string
          client_id?: string | null
          created_at?: string
          endpoint: string
          failures?: number
          id?: string
          last_used_at?: string | null
          p256dh: string
          tenant_id: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          auth?: string
          client_id?: string | null
          created_at?: string
          endpoint?: string
          failures?: number
          id?: string
          last_used_at?: string | null
          p256dh?: string
          tenant_id?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reminder_rules: {
        Row: {
          catch_up: boolean
          channel_order: Database["public"]["Enums"]["message_channel"][]
          created_at: string
          enabled: boolean
          id: string
          name: string
          offset_minutes: number
          only_if_missed: boolean
          send_window_end: string | null
          send_window_start: string | null
          service_ids: string[]
          statuses: Database["public"]["Enums"]["appointment_status"][]
          tenant_id: string
          trigger: Database["public"]["Enums"]["reminder_trigger"]
          updated_at: string
        }
        Insert: {
          catch_up?: boolean
          channel_order?: Database["public"]["Enums"]["message_channel"][]
          created_at?: string
          enabled?: boolean
          id?: string
          name: string
          offset_minutes: number
          only_if_missed?: boolean
          send_window_end?: string | null
          send_window_start?: string | null
          service_ids?: string[]
          statuses?: Database["public"]["Enums"]["appointment_status"][]
          tenant_id: string
          trigger: Database["public"]["Enums"]["reminder_trigger"]
          updated_at?: string
        }
        Update: {
          catch_up?: boolean
          channel_order?: Database["public"]["Enums"]["message_channel"][]
          created_at?: string
          enabled?: boolean
          id?: string
          name?: string
          offset_minutes?: number
          only_if_missed?: boolean
          send_window_end?: string | null
          send_window_start?: string | null
          service_ids?: string[]
          statuses?: Database["public"]["Enums"]["appointment_status"][]
          tenant_id?: string
          trigger?: Database["public"]["Enums"]["reminder_trigger"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_rules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      rule_templates: {
        Row: {
          channel: Database["public"]["Enums"]["message_channel"]
          rule_id: string
          template_id: string
          tenant_id: string
        }
        Insert: {
          channel: Database["public"]["Enums"]["message_channel"]
          rule_id: string
          template_id: string
          tenant_id: string
        }
        Update: {
          channel?: Database["public"]["Enums"]["message_channel"]
          rule_id?: string
          template_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "rule_templates_rule_id_fkey"
            columns: ["rule_id"]
            isOneToOne: false
            referencedRelation: "reminder_rules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rule_templates_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "message_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rule_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      service_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      service_price_history: {
        Row: {
          changed_by: string | null
          id: string
          price_cents: number | null
          price_mode: Database["public"]["Enums"]["price_mode"]
          service_id: string
          tenant_id: string
          valid_from: string
        }
        Insert: {
          changed_by?: string | null
          id?: string
          price_cents?: number | null
          price_mode: Database["public"]["Enums"]["price_mode"]
          service_id: string
          tenant_id: string
          valid_from?: string
        }
        Update: {
          changed_by?: string | null
          id?: string
          price_cents?: number | null
          price_mode?: Database["public"]["Enums"]["price_mode"]
          service_id?: string
          tenant_id?: string
          valid_from?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_price_history_service_id_fkey"
            columns: ["service_id"]
            isOneToOne: false
            referencedRelation: "services"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_price_history_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      services: {
        Row: {
          buffer_minutes: number
          capacity: number
          category_id: string | null
          created_at: string
          description: string | null
          duration_minutes: number
          id: string
          is_active: boolean
          is_bookable_online: boolean
          name: string
          preparation_note: string | null
          price_cents: number | null
          price_mode: Database["public"]["Enums"]["price_mode"]
          sort_order: number
          tenant_id: string
          updated_at: string
        }
        Insert: {
          buffer_minutes?: number
          capacity?: number
          category_id?: string | null
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean
          is_bookable_online?: boolean
          name: string
          preparation_note?: string | null
          price_cents?: number | null
          price_mode?: Database["public"]["Enums"]["price_mode"]
          sort_order?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          buffer_minutes?: number
          capacity?: number
          category_id?: string | null
          created_at?: string
          description?: string | null
          duration_minutes?: number
          id?: string
          is_active?: boolean
          is_bookable_online?: boolean
          name?: string
          preparation_note?: string | null
          price_cents?: number | null
          price_mode?: Database["public"]["Enums"]["price_mode"]
          sort_order?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "services_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "services_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_payments: {
        Row: {
          covers_from: string
          covers_until: string
          created_at: string
          created_by: string | null
          expected_cents: number
          id: string
          note: string | null
          paid_cents: number
          payment_id: string | null
          source: string
          tenant_id: string
        }
        Insert: {
          covers_from: string
          covers_until: string
          created_at?: string
          created_by?: string | null
          expected_cents: number
          id?: string
          note?: string | null
          paid_cents: number
          payment_id?: string | null
          source: string
          tenant_id: string
        }
        Update: {
          covers_from?: string
          covers_until?: string
          created_at?: string
          created_by?: string | null
          expected_cents?: number
          id?: string
          note?: string | null
          paid_cents?: number
          payment_id?: string | null
          source?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscription_payments_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "subscription_payments_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      team_alerts: {
        Row: {
          appointment_id: string | null
          attempts: number
          body: string
          created_at: string
          failed_at: string | null
          id: string
          kind: string
          last_error: string | null
          sent_at: string | null
          tag: string | null
          tenant_id: string
          title: string
          url: string | null
        }
        Insert: {
          appointment_id?: string | null
          attempts?: number
          body: string
          created_at?: string
          failed_at?: string | null
          id?: string
          kind: string
          last_error?: string | null
          sent_at?: string | null
          tag?: string | null
          tenant_id: string
          title: string
          url?: string | null
        }
        Update: {
          appointment_id?: string | null
          attempts?: number
          body?: string
          created_at?: string
          failed_at?: string | null
          id?: string
          kind?: string
          last_error?: string | null
          sent_at?: string | null
          tag?: string | null
          tenant_id?: string
          title?: string
          url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "team_alerts_appointment_id_fkey"
            columns: ["appointment_id"]
            isOneToOne: false
            referencedRelation: "appointments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "team_alerts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          currency: string
          id: string
          locale: string
          logo_path: string | null
          name: string
          rubro: string
          slug: string
          status: string
          tema: string | null
          timezone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          id?: string
          locale?: string
          logo_path?: string | null
          name: string
          rubro?: string
          slug: string
          status?: string
          tema?: string | null
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          id?: string
          locale?: string
          logo_path?: string | null
          name?: string
          rubro?: string
          slug?: string
          status?: string
          tema?: string | null
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      visitas_portada: {
        Row: {
          dia: string
          ruta: string
          visitas: number
        }
        Insert: {
          dia: string
          ruta: string
          visitas?: number
        }
        Update: {
          dia?: string
          ruta?: string
          visitas?: number
        }
        Relationships: []
      }
      whatsapp_accounts: {
        Row: {
          access_token: string
          app_secret: string | null
          created_at: string
          display_phone: string | null
          last_checked_at: string | null
          messaging_limit: string | null
          onboarding: string
          phone_number_id: string
          quality_rating: string | null
          status: string
          tenant_id: string
          updated_at: string
          verify_token: string | null
          waba_id: string | null
        }
        Insert: {
          access_token: string
          app_secret?: string | null
          created_at?: string
          display_phone?: string | null
          last_checked_at?: string | null
          messaging_limit?: string | null
          onboarding?: string
          phone_number_id: string
          quality_rating?: string | null
          status?: string
          tenant_id: string
          updated_at?: string
          verify_token?: string | null
          waba_id?: string | null
        }
        Update: {
          access_token?: string
          app_secret?: string | null
          created_at?: string
          display_phone?: string | null
          last_checked_at?: string | null
          messaging_limit?: string | null
          onboarding?: string
          phone_number_id?: string
          quality_rating?: string | null
          status?: string
          tenant_id?: string
          updated_at?: string
          verify_token?: string | null
          waba_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_accounts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_inbound: {
        Row: {
          action_taken: string | null
          body: string | null
          client_id: string | null
          from_phone: string
          id: string
          kind: string
          payload: string | null
          received_at: string
          tenant_id: string
          wa_message_id: string
        }
        Insert: {
          action_taken?: string | null
          body?: string | null
          client_id?: string | null
          from_phone: string
          id?: string
          kind: string
          payload?: string | null
          received_at?: string
          tenant_id: string
          wa_message_id: string
        }
        Update: {
          action_taken?: string | null
          body?: string | null
          client_id?: string | null
          from_phone?: string
          id?: string
          kind?: string
          payload?: string | null
          received_at?: string
          tenant_id?: string
          wa_message_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_inbound_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_inbound_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_outbound: {
        Row: {
          body: string
          client_id: string | null
          error: string | null
          id: string
          sent_at: string
          sent_by: string | null
          tenant_id: string
          to_phone: string
          wa_message_id: string | null
        }
        Insert: {
          body: string
          client_id?: string | null
          error?: string | null
          id?: string
          sent_at?: string
          sent_by?: string | null
          tenant_id: string
          to_phone: string
          wa_message_id?: string | null
        }
        Update: {
          body?: string
          client_id?: string | null
          error?: string | null
          id?: string
          sent_at?: string
          sent_by?: string | null
          tenant_id?: string
          to_phone?: string
          wa_message_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_outbound_client_id_fkey"
            columns: ["client_id"]
            isOneToOne: false
            referencedRelation: "clients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_outbound_sent_by_fkey"
            columns: ["sent_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_outbound_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_reads: {
        Row: {
          last_read_at: string
          telefono: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          last_read_at?: string
          telefono: string
          tenant_id: string
          user_id: string
        }
        Update: {
          last_read_at?: string
          telefono?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_reads_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "whatsapp_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      baileys_sessions_view: {
        Row: {
          error_message: string | null
          last_connected_at: string | null
          last_message_sent_at: string | null
          linked_at: string | null
          phone_number: string | null
          qr_code: string | null
          status: string | null
          tenant_id: string | null
          updated_at: string | null
        }
        Insert: {
          error_message?: string | null
          last_connected_at?: string | null
          last_message_sent_at?: string | null
          linked_at?: string | null
          phone_number?: string | null
          qr_code?: string | null
          status?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Update: {
          error_message?: string | null
          last_connected_at?: string | null
          last_message_sent_at?: string | null
          linked_at?: string | null
          phone_number?: string | null
          qr_code?: string | null
          status?: string | null
          tenant_id?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "baileys_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_mensajes: {
        Row: {
          body: string | null
          client_id: string | null
          cuando: string | null
          entrante: boolean | null
          kind: string | null
          payload: string | null
          sent_by: string | null
          telefono: string | null
          tenant_id: string | null
        }
        Relationships: []
      }
      whatsapp_status: {
        Row: {
          display_phone: string | null
          has_app_secret: boolean | null
          has_token: boolean | null
          last_checked_at: string | null
          messaging_limit: string | null
          onboarding: string | null
          quality_rating: string | null
          status: string | null
          tenant_id: string | null
          verify_token: string | null
          waba_id: string | null
        }
        Insert: {
          display_phone?: string | null
          has_app_secret?: never
          has_token?: never
          last_checked_at?: string | null
          messaging_limit?: string | null
          onboarding?: string | null
          quality_rating?: string | null
          status?: string | null
          tenant_id?: string | null
          verify_token?: string | null
          waba_id?: string | null
        }
        Update: {
          display_phone?: string | null
          has_app_secret?: never
          has_token?: never
          last_checked_at?: string | null
          messaging_limit?: string | null
          onboarding?: string | null
          quality_rating?: string | null
          status?: string | null
          tenant_id?: string | null
          verify_token?: string | null
          waba_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_accounts_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      account_summary: { Args: never; Returns: Json }
      appointment_paid_cents: {
        Args: { p_appointment: string }
        Returns: number
      }
      billing_link_save: {
        Args: {
          p_amount_cents?: number
          p_period: string
          p_preference_id: string
          p_url: string
        }
        Returns: Json
      }
      billing_nudge: { Args: never; Returns: Json }
      book_appointment: {
        Args: {
          p_client: string
          p_notes?: string
          p_service_ids: string[]
          p_starts_at: string
        }
        Returns: string
      }
      booking_cancel: {
        Args: { p_reason?: string; p_token: string }
        Returns: Json
      }
      booking_confirm: { Args: { p_token: string }; Returns: Json }
      booking_create: {
        Args: {
          p_email?: string
          p_first_name: string
          p_last_name: string
          p_notes?: string
          p_phone: string
          p_service_ids: string[]
          p_slug: string
          p_starts_at: string
        }
        Returns: Json
      }
      booking_manage: { Args: { p_token: string }; Returns: Json }
      booking_manage_slots: {
        Args: { p_date: string; p_token: string }
        Returns: {
          slot: string
        }[]
      }
      booking_page: { Args: { p_slug: string }; Returns: Json }
      booking_reschedule: {
        Args: { p_starts_at: string; p_token: string }
        Returns: Json
      }
      booking_slots: {
        Args: { p_date: string; p_service_ids: string[]; p_slug: string }
        Returns: {
          slot: string
        }[]
      }
      booking_subscribe_push: {
        Args: {
          p_auth: string
          p_endpoint: string
          p_p256dh: string
          p_token: string
          p_user_agent?: string
        }
        Returns: Json
      }
      cash_close_session: {
        Args: { p_counted_cents: number; p_notes?: string; p_session: string }
        Returns: Json
      }
      cash_open_session: { Args: { p_opening_cents?: number }; Returns: string }
      cash_reverse_movement: {
        Args: { p_movement: string; p_reason?: string }
        Returns: string
      }
      cerrar_dia: {
        Args: {
          p_cobrar: string[]
          p_faltaron: string[]
          p_metodo?: Database["public"]["Enums"]["payment_method"]
          p_vinieron: string[]
        }
        Returns: Json
      }
      clientes_para_recuperar: {
        Args: { p_dias?: number; p_tenant: string }
        Returns: {
          first_name: string
          id: string
          last_name: string
          phone_e164: string
          ultima_visita: string
          ultimo_servicio: string
          visitas: number
        }[]
      }
      count_phone_duplicates: { Args: { p_client: string }; Returns: number }
      create_tenant: {
        Args: { p_name: string; p_slug: string }
        Returns: {
          created_at: string
          currency: string
          id: string
          locale: string
          logo_path: string | null
          name: string
          rubro: string
          slug: string
          status: string
          tema: string | null
          timezone: string
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "tenants"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      google_calendar_estado: { Args: { p_tenant: string }; Returns: Json }
      logo_negocio: { Args: { p_slug: string }; Returns: string }
      platform_accounts: { Args: never; Returns: Json }
      platform_auditoria: { Args: never; Returns: Json }
      platform_baileys_sessions: { Args: never; Returns: Json }
      platform_delete_tenant: {
        Args: { p_confirm: string; p_tenant: string }
        Returns: Json
      }
      platform_deshacer_pago: { Args: { p_pago: string }; Returns: Json }
      platform_embudo: { Args: never; Returns: Json }
      platform_mark_paid: {
        Args: { p_note?: string; p_period: string; p_tenant: string }
        Returns: Json
      }
      platform_nudge: {
        Args: { p_period: string; p_tenant: string }
        Returns: Json
      }
      platform_pago_suscripcion: {
        Args: { p_monto_cents: number; p_nota?: string; p_tenant: string }
        Returns: Json
      }
      platform_set_billing: {
        Args: {
          p_bps: number
          p_fixed_cents: number
          p_mode: string
          p_tenant: string
        }
        Returns: Json
      }
      platform_set_month_amount: {
        Args: {
          p_amount_cents: number
          p_note?: string
          p_period: string
          p_tenant: string
        }
        Returns: Json
      }
      platform_set_tema: {
        Args: { p_tema: string; p_tenant: string }
        Returns: Json
      }
      platform_suscripciones: { Args: never; Returns: Json }
      platform_temas: { Args: never; Returns: Json }
      platform_unmark_paid: {
        Args: { p_period: string; p_tenant: string }
        Returns: Json
      }
      platform_visitas: { Args: never; Returns: Json }
      register_push_subscription: {
        Args: {
          p_auth: string
          p_client_id?: string
          p_endpoint: string
          p_p256dh: string
          p_user_agent?: string
        }
        Returns: string
      }
      registrar_clic: { Args: { p_boton: string }; Returns: undefined }
      registrar_visita: { Args: { p_ruta: string }; Returns: undefined }
      report_period: { Args: { p_from: string; p_to: string }; Returns: Json }
      rpc_avisos_diagnostico: { Args: never; Returns: Json }
      rpc_claim_due_jobs: {
        Args: { p_limit?: number }
        Returns: {
          appointment_id: string | null
          attempts: number
          channel: Database["public"]["Enums"]["message_channel"] | null
          client_id: string
          cost_cents: number
          created_at: string
          dedupe_key: string
          delivered_at: string | null
          id: string
          last_error: string | null
          provider_message_id: string | null
          read_at: string | null
          rendered_body: string | null
          rendered_subject: string | null
          rule_id: string | null
          scheduled_for: string
          sent_at: string | null
          skip_reason: string | null
          status: Database["public"]["Enums"]["job_status"]
          template_id: string | null
          tenant_id: string
          updated_at: string
          was_test: boolean
        }[]
        SetofOptions: {
          from: "*"
          to: "message_jobs"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rpc_claim_team_alerts: {
        Args: { p_limit?: number }
        Returns: {
          appointment_id: string | null
          attempts: number
          body: string
          created_at: string
          failed_at: string | null
          id: string
          kind: string
          last_error: string | null
          sent_at: string | null
          tag: string | null
          tenant_id: string
          title: string
          url: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "team_alerts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      rpc_drop_push_subscription: {
        Args: { p_endpoint: string }
        Returns: undefined
      }
      rpc_finish_job: {
        Args: {
          p_body?: string
          p_error?: string
          p_id: string
          p_ok: boolean
          p_permanent?: boolean
          p_provider_id?: string
          p_subject?: string
          p_was_test?: boolean
        }
        Returns: undefined
      }
      rpc_finish_team_alert: {
        Args: { p_error?: string; p_id: string; p_ok: boolean }
        Returns: undefined
      }
      rpc_google_conectar: {
        Args: {
          p_calendar_id: string
          p_email: string
          p_por: string
          p_refresh_token: string
          p_tenant: string
        }
        Returns: number
      }
      rpc_google_resultado: {
        Args: {
          p_appointment: string
          p_desconectar?: boolean
          p_error?: string
          p_ok: boolean
        }
        Returns: undefined
      }
      rpc_google_tomar: {
        Args: { p_limit?: number }
        Returns: {
          appointment_id: string
          calendar_id: string
          cliente: string
          ends_at: string
          notes: string
          refresh_token: string
          servicios: string
          starts_at: string
          status: string
          telefono: string
          tenant_id: string
          time_zone: string
        }[]
      }
      rpc_handle_inbound: {
        Args: {
          p_body?: string
          p_from: string
          p_kind: string
          p_payload?: string
          p_phone_number_id: string
          p_wa_message_id: string
        }
        Returns: Json
      }
      rpc_jobs_payload: {
        Args: { p_ids: string[] }
        Returns: {
          access_token: string
          appointment_at: string
          appointment_id: string
          channel: Database["public"]["Enums"]["message_channel"]
          client_email: string
          client_id: string
          client_name: string
          client_phone: string
          job_id: string
          manage_url: string
          phone_number_id: string
          preparation: string
          provider_language: string
          provider_name: string
          quick_replies: string[]
          service_names: string
          template_body: string
          template_subject: string
          tenant_id: string
          tenant_name: string
          tenant_timezone: string
          test_mode: boolean
        }[]
      }
      rpc_mark_template_status: {
        Args: { p_provider_name: string; p_status: string; p_tenant: string }
        Returns: undefined
      }
      rpc_mercadopago_paid: {
        Args: {
          p_external_reference: string
          p_paid_cents?: number
          p_payment_id: string
        }
        Returns: Json
      }
      rpc_mercadopago_suscripcion: {
        Args: {
          p_external_reference: string
          p_paid_cents: number
          p_payment_id: string
        }
        Returns: Json
      }
      rpc_platform_admin_add: { Args: { p_email: string }; Returns: Json }
      rpc_platform_admin_remove: { Args: { p_email: string }; Returns: Json }
      rpc_push_targets: {
        Args: { p_client: string }
        Returns: {
          auth: string
          endpoint: string
          p256dh: string
        }[]
      }
      rpc_record_account_health: {
        Args: {
          p_limit?: string
          p_phone_number_id: string
          p_quality?: string
          p_status?: string
        }
        Returns: undefined
      }
      rpc_record_delivery: {
        Args: { p_error?: string; p_provider_id: string; p_status: string }
        Returns: undefined
      }
      rpc_record_outbound: {
        Args: {
          p_body: string
          p_error?: string
          p_sent_by?: string
          p_tenant: string
          p_to_phone: string
          p_wa_message_id?: string
        }
        Returns: string
      }
      rpc_record_reply: {
        Args: {
          p_body: string
          p_error?: string
          p_phone_number_id: string
          p_to_phone: string
          p_wa_message_id?: string
        }
        Returns: string
      }
      rpc_set_platform_setting: {
        Args: { p_key: string; p_value: string }
        Returns: Json
      }
      rpc_set_template_provider_name: {
        Args: {
          p_nuevo_nombre: string
          p_provider_name: string
          p_tenant: string
        }
        Returns: undefined
      }
      rpc_team_push_targets: {
        Args: { p_tenant: string }
        Returns: {
          auth: string
          endpoint: string
          p256dh: string
        }[]
      }
      rpc_tenant_owner: { Args: { p_tenant: string }; Returns: Json }
      rpc_webhook_secrets: {
        Args: { p_phone_number_id: string }
        Returns: {
          app_secret: string
          tenant_id: string
          verify_token: string
        }[]
      }
      rpc_whatsapp_credentials: { Args: { p_tenant: string }; Returns: Json }
      send_test_alert: { Args: never; Returns: Json }
      session_expected_cents_public: {
        Args: { p_session: string }
        Returns: number
      }
      simulate_rule: {
        Args: {
          p_channel_order: Database["public"]["Enums"]["message_channel"][]
          p_days_ahead?: number
          p_offset_minutes: number
          p_only_if_missed?: boolean
          p_service_ids?: string[]
          p_statuses?: Database["public"]["Enums"]["appointment_status"][]
          p_trigger: Database["public"]["Enums"]["reminder_trigger"]
        }
        Returns: {
          channel: Database["public"]["Enums"]["message_channel"]
          cost_cents: number
          recipients: number
        }[]
      }
      suscripcion_estado: { Args: { p_tenant: string }; Returns: Json }
      suscripcion_link_save: {
        Args: {
          p_amount_cents: number
          p_cycle: string
          p_preference_id: string
          p_tenant: string
          p_url: string
        }
        Returns: Json
      }
      team_invite: {
        Args: {
          p_label?: string
          p_role: Database["public"]["Enums"]["app_role"]
        }
        Returns: Json
      }
      team_join: { Args: { p_token: string }; Returns: Json }
      team_members: { Args: never; Returns: Json }
      team_remove: { Args: { p_user: string }; Returns: Json }
      unregister_push_subscription: {
        Args: { p_endpoint: string }
        Returns: undefined
      }
      whatsapp_connect: {
        Args: {
          p_access_token: string
          p_app_secret?: string
          p_display_phone?: string
          p_onboarding?: string
          p_phone_number_id: string
          p_verify_token?: string
          p_waba_id?: string
        }
        Returns: Json
      }
      whatsapp_conversacion: {
        Args: { p_telefono: string; p_tenant: string }
        Returns: {
          body: string
          cuando: string
          entrante: boolean
          payload: string
          sent_by: string
        }[]
      }
      whatsapp_conversaciones: {
        Args: { p_tenant: string }
        Returns: {
          client_id: string
          nombre: string
          sin_responder: boolean
          telefono: string
          ultimo_at: string
          ultimo_entrante: boolean
          ultimo_texto: string
          ventana_hasta: string
        }[]
      }
      whatsapp_disconnect: { Args: never; Returns: Json }
      whatsapp_marcar_visto: {
        Args: { p_telefono: string; p_tenant: string }
        Returns: undefined
      }
      whatsapp_sin_ver: { Args: { p_tenant: string }; Returns: number }
    }
    Enums: {
      app_role: "owner" | "admin" | "staff" | "reception"
      appointment_source: "staff" | "online" | "import"
      appointment_status:
        | "pending"
        | "confirmed"
        | "attended"
        | "no_show"
        | "cancelled"
      channel_mode: "auto" | "email" | "whatsapp" | "none"
      job_status:
        | "pending"
        | "sending"
        | "sent"
        | "failed"
        | "skipped"
        | "cancelled"
      membership_status: "active" | "invited" | "suspended"
      message_category: "utility" | "marketing"
      message_channel: "push" | "email" | "whatsapp"
      movement_kind: "income" | "expense"
      payment_method:
        | "cash"
        | "transfer"
        | "debit"
        | "credit"
        | "mercadopago"
        | "other"
      price_mode: "fixed" | "on_request"
      reminder_trigger:
        | "before_appointment"
        | "after_appointment"
        | "birthday"
        | "no_activity"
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
      app_role: ["owner", "admin", "staff", "reception"],
      appointment_source: ["staff", "online", "import"],
      appointment_status: [
        "pending",
        "confirmed",
        "attended",
        "no_show",
        "cancelled",
      ],
      channel_mode: ["auto", "email", "whatsapp", "none"],
      job_status: [
        "pending",
        "sending",
        "sent",
        "failed",
        "skipped",
        "cancelled",
      ],
      membership_status: ["active", "invited", "suspended"],
      message_category: ["utility", "marketing"],
      message_channel: ["push", "email", "whatsapp"],
      movement_kind: ["income", "expense"],
      payment_method: [
        "cash",
        "transfer",
        "debit",
        "credit",
        "mercadopago",
        "other",
      ],
      price_mode: ["fixed", "on_request"],
      reminder_trigger: [
        "before_appointment",
        "after_appointment",
        "birthday",
        "no_activity",
      ],
    },
  },
} as const

