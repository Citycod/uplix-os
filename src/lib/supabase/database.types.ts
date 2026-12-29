export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Int8 = number | string

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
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
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_daily_reminder_on: string | null
          p256dh: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_daily_reminder_on?: string | null
          p256dh: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_daily_reminder_on?: string | null
          p256dh?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_subscriptions_workspace_id_user_id_fkey"
            columns: ["workspace_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          id: string
          new_data: Json | null
          old_data: Json | null
          row_id: string
          table_name: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          row_id: string
          table_name: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          id?: string
          new_data?: Json | null
          old_data?: Json | null
          row_id?: string
          table_name?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      book_notes: {
        Row: {
          body: string
          book_id: string
          created_at: string
          id: string
          kind: string
          page: number | null
          updated_at: string
          workspace_id: string
        }
        Insert: {
          body: string
          book_id: string
          created_at?: string
          id?: string
          kind: string
          page?: number | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          body?: string
          book_id?: string
          created_at?: string
          id?: string
          kind?: string
          page?: number | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      books: {
        Row: {
          author: string | null
          cover_url: string | null
          created_at: string
          finished_on: string | null
          goal_id: string | null
          id: string
          isbn: string | null
          life_area_id: string
          rating: number | null
          started_on: string | null
          status: string
          title: string
          total_pages: number
          updated_at: string
          verdict: string | null
          workspace_id: string
        }
        Insert: {
          author?: string | null
          cover_url?: string | null
          created_at?: string
          finished_on?: string | null
          goal_id?: string | null
          id?: string
          isbn?: string | null
          life_area_id: string
          rating?: number | null
          started_on?: string | null
          status?: string
          title: string
          total_pages: number
          updated_at?: string
          verdict?: string | null
          workspace_id: string
        }
        Update: {
          author?: string | null
          cover_url?: string | null
          created_at?: string
          finished_on?: string | null
          goal_id?: string | null
          id?: string
          isbn?: string | null
          life_area_id?: string
          rating?: number | null
          started_on?: string | null
          status?: string
          title?: string
          total_pages?: number
          updated_at?: string
          verdict?: string | null
          workspace_id?: string
        }
        Relationships: []
      }
      daily_entries: {
        Row: {
          carries_over: string
          created_at: string
          did: string
          entry_date: string
          id: string
          mood: number | null
          updated_at: string
          win: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          carries_over?: string
          created_at?: string
          did?: string
          entry_date: string
          id?: string
          mood?: number | null
          updated_at?: string
          win?: string
          workspace_id: string
        }
        Update: {
          carries_over?: string
          created_at?: string
          did?: string
          entry_date?: string
          id?: string
          mood?: number | null
          updated_at?: string
          win?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_entries_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      finance_categories: {
        Row: {
          archived_at: string | null
          created_at: string
          id: string
          kind: string
          name: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          id?: string
          kind: string
          name: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          id?: string
          kind?: string
          name?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "finance_categories_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_accounts: {
        Row: {
          archived_at: string | null
          created_at: string
          currency_code: string
          id: string
          name: string
          opening_balance_minor: Int8
          type: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          created_at?: string
          currency_code: string
          id?: string
          name: string
          opening_balance_minor?: Int8
          type: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          currency_code?: string
          id?: string
          name?: string
          opening_balance_minor?: Int8
          type?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "financial_accounts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_milestones: {
        Row: {
          completed_at: string | null
          created_at: string
          due_date: string | null
          goal_id: string
          id: string
          status: string
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          goal_id: string
          id?: string
          status?: string
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          goal_id?: string
          id?: string
          status?: string
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goal_milestones_workspace_id_goal_id_fkey"
            columns: ["workspace_id", "goal_id"]
            isOneToOne: false
            referencedRelation: "goal_activity"
            referencedColumns: ["workspace_id", "goal_id"]
          },
          {
            foreignKeyName: "goal_milestones_workspace_id_goal_id_fkey"
            columns: ["workspace_id", "goal_id"]
            isOneToOne: false
            referencedRelation: "goal_progress"
            referencedColumns: ["workspace_id", "goal_id"]
          },
          {
            foreignKeyName: "goal_milestones_workspace_id_goal_id_fkey"
            columns: ["workspace_id", "goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      goals: {
        Row: {
          created_at: string
          current_value: number
          due_date: string
          id: string
          life_area_id: string
          metric_type: string
          parent_goal_id: string | null
          period_type: string
          start_date: string
          status: string
          target_value: number | null
          title: string
          unit: string | null
          updated_at: string
          why: string | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_value?: number
          due_date: string
          id?: string
          life_area_id: string
          metric_type?: string
          parent_goal_id?: string | null
          period_type: string
          start_date: string
          status?: string
          target_value?: number | null
          title: string
          unit?: string | null
          updated_at?: string
          why?: string | null
          workspace_id: string
        }
        Update: {
          created_at?: string
          current_value?: number
          due_date?: string
          id?: string
          life_area_id?: string
          metric_type?: string
          parent_goal_id?: string | null
          period_type?: string
          start_date?: string
          status?: string
          target_value?: number | null
          title?: string
          unit?: string | null
          updated_at?: string
          why?: string | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goals_workspace_id_life_area_id_fkey"
            columns: ["workspace_id", "life_area_id"]
            isOneToOne: false
            referencedRelation: "life_areas"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "goals_workspace_id_parent_goal_id_fkey"
            columns: ["workspace_id", "parent_goal_id"]
            isOneToOne: false
            referencedRelation: "goal_activity"
            referencedColumns: ["workspace_id", "goal_id"]
          },
          {
            foreignKeyName: "goals_workspace_id_parent_goal_id_fkey"
            columns: ["workspace_id", "parent_goal_id"]
            isOneToOne: false
            referencedRelation: "goal_progress"
            referencedColumns: ["workspace_id", "goal_id"]
          },
          {
            foreignKeyName: "goals_workspace_id_parent_goal_id_fkey"
            columns: ["workspace_id", "parent_goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      habit_logs: {
        Row: {
          created_at: string
          done: boolean
          habit_id: string
          id: string
          log_date: string
          note: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          done?: boolean
          habit_id: string
          id?: string
          log_date: string
          note?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          done?: boolean
          habit_id?: string
          id?: string
          log_date?: string
          note?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "habit_logs_workspace_id_habit_id_fkey"
            columns: ["workspace_id", "habit_id"]
            isOneToOne: false
            referencedRelation: "habit_streaks"
            referencedColumns: ["workspace_id", "habit_id"]
          },
          {
            foreignKeyName: "habit_logs_workspace_id_habit_id_fkey"
            columns: ["workspace_id", "habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      habits: {
        Row: {
          active: boolean
          created_at: string
          id: string
          is_private: boolean
          life_area_id: string
          name: string
          schedule_type: string
          sort_order: number
          target_per_week: number | null
          updated_at: string
          weekdays: number[] | null
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          is_private?: boolean
          life_area_id: string
          name: string
          schedule_type?: string
          sort_order?: number
          target_per_week?: number | null
          updated_at?: string
          weekdays?: number[] | null
          workspace_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          is_private?: boolean
          life_area_id?: string
          name?: string
          schedule_type?: string
          sort_order?: number
          target_per_week?: number | null
          updated_at?: string
          weekdays?: number[] | null
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habits_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "habits_workspace_id_life_area_id_fkey"
            columns: ["workspace_id", "life_area_id"]
            isOneToOne: false
            referencedRelation: "life_areas"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      interactions: {
        Row: {
          created_at: string
          id: string
          kind: string
          note: string | null
          occurred_at: string
          person_id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          note?: string | null
          occurred_at?: string
          person_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          note?: string | null
          occurred_at?: string
          person_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interactions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interactions_workspace_id_person_id_fkey"
            columns: ["workspace_id", "person_id"]
            isOneToOne: false
            referencedRelation: "people"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "interactions_workspace_id_person_id_fkey"
            columns: ["workspace_id", "person_id"]
            isOneToOne: false
            referencedRelation: "people_due"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      life_areas: {
        Row: {
          color: string
          created_at: string
          id: string
          is_private: boolean
          key: string
          name: string
          sort_order: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          id?: string
          is_private?: boolean
          key: string
          name: string
          sort_order?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          color?: string
          created_at?: string
          id?: string
          is_private?: boolean
          key?: string
          name?: string
          sort_order?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "life_areas_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      people: {
        Row: {
          archived_at: string | null
          contact_rhythm_days: number | null
          created_at: string
          id: string
          last_contact_at: string | null
          name: string
          next_followup_at: string | null
          notes: string | null
          relationship_tag: string
          snoozed_until: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          contact_rhythm_days?: number | null
          created_at?: string
          id?: string
          last_contact_at?: string | null
          name: string
          next_followup_at?: string | null
          notes?: string | null
          relationship_tag?: string
          snoozed_until?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          archived_at?: string | null
          contact_rhythm_days?: number | null
          created_at?: string
          id?: string
          last_contact_at?: string | null
          name?: string
          next_followup_at?: string | null
          notes?: string | null
          relationship_tag?: string
          snoozed_until?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "people_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      reading_sessions: {
        Row: {
          book_id: string
          created_at: string
          id: string
          minutes: number | null
          page_from: number
          page_to: number
          read_on: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          book_id: string
          created_at?: string
          id?: string
          minutes?: number | null
          page_from: number
          page_to: number
          read_on: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          id?: string
          minutes?: number | null
          page_from?: number
          page_to?: number
          read_on?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          created_at: string
          currency_code: string
          id: string
          linked_account_id: string | null
          name: string
          target_date: string | null
          target_minor: Int8
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency_code: string
          id?: string
          linked_account_id?: string | null
          name: string
          target_date?: string | null
          target_minor: Int8
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          currency_code?: string
          id?: string
          linked_account_id?: string | null
          name?: string
          target_date?: string | null
          target_minor?: Int8
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_goals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "savings_goals_workspace_id_linked_account_id_currency_code_fkey"
            columns: ["workspace_id", "linked_account_id", "currency_code"]
            isOneToOne: false
            referencedRelation: "account_balances"
            referencedColumns: ["workspace_id", "account_id", "currency_code"]
          },
          {
            foreignKeyName: "savings_goals_workspace_id_linked_account_id_currency_code_fkey"
            columns: ["workspace_id", "linked_account_id", "currency_code"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["workspace_id", "id", "currency_code"]
          },
        ]
      }
      task_goal_links: {
        Row: {
          created_at: string
          goal_id: string
          task_id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          goal_id: string
          task_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          goal_id?: string
          task_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "task_goal_links_workspace_id_goal_id_fkey"
            columns: ["workspace_id", "goal_id"]
            isOneToOne: false
            referencedRelation: "goal_activity"
            referencedColumns: ["workspace_id", "goal_id"]
          },
          {
            foreignKeyName: "task_goal_links_workspace_id_goal_id_fkey"
            columns: ["workspace_id", "goal_id"]
            isOneToOne: false
            referencedRelation: "goal_progress"
            referencedColumns: ["workspace_id", "goal_id"]
          },
          {
            foreignKeyName: "task_goal_links_workspace_id_goal_id_fkey"
            columns: ["workspace_id", "goal_id"]
            isOneToOne: false
            referencedRelation: "goals"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "task_goal_links_workspace_id_task_id_fkey"
            columns: ["workspace_id", "task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      tasks: {
        Row: {
          completed_at: string | null
          created_at: string
          due_date: string | null
          estimate_min: number | null
          id: string
          is_top3_for: string | null
          notes: string | null
          priority: string
          roll_count: number
          status: string
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          estimate_min?: number | null
          id?: string
          is_top3_for?: string | null
          notes?: string | null
          priority?: string
          roll_count?: number
          status?: string
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          due_date?: string | null
          estimate_min?: number | null
          id?: string
          is_top3_for?: string | null
          notes?: string | null
          priority?: string
          roll_count?: number
          status?: string
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          account_id: string
          amount_minor: Int8
          category_id: string | null
          created_at: string
          currency_code: string
          id: string
          kind: string
          note: string | null
          occurred_on: string
          transfer_to_account_id: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          amount_minor: Int8
          category_id?: string | null
          created_at?: string
          currency_code: string
          id?: string
          kind: string
          note?: string | null
          occurred_on: string
          transfer_to_account_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          account_id?: string
          amount_minor?: Int8
          category_id?: string | null
          created_at?: string
          currency_code?: string
          id?: string
          kind?: string
          note?: string | null
          occurred_on?: string
          transfer_to_account_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_workspace_id_account_id_currency_code_fkey"
            columns: ["workspace_id", "account_id", "currency_code"]
            isOneToOne: false
            referencedRelation: "account_balances"
            referencedColumns: ["workspace_id", "account_id", "currency_code"]
          },
          {
            foreignKeyName: "transactions_workspace_id_account_id_currency_code_fkey"
            columns: ["workspace_id", "account_id", "currency_code"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["workspace_id", "id", "currency_code"]
          },
          {
            foreignKeyName: "transactions_workspace_id_category_id_kind_fkey"
            columns: ["workspace_id", "category_id", "kind"]
            isOneToOne: false
            referencedRelation: "finance_categories"
            referencedColumns: ["workspace_id", "id", "kind"]
          },
          {
            foreignKeyName: "transactions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_workspace_id_transfer_to_account_id_currency__fkey"
            columns: ["workspace_id", "transfer_to_account_id", "currency_code"]
            isOneToOne: false
            referencedRelation: "account_balances"
            referencedColumns: ["workspace_id", "account_id", "currency_code"]
          },
          {
            foreignKeyName: "transactions_workspace_id_transfer_to_account_id_currency__fkey"
            columns: ["workspace_id", "transfer_to_account_id", "currency_code"]
            isOneToOne: false
            referencedRelation: "financial_accounts"
            referencedColumns: ["workspace_id", "id", "currency_code"]
          },
        ]
      }
      weekly_review_priorities: {
        Row: {
          created_at: string
          due_date: string | null
          id: string
          life_area_id: string
          review_id: string
          sort_order: number
          task_id: string | null
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date?: string | null
          id?: string
          life_area_id: string
          review_id: string
          sort_order?: number
          task_id?: string | null
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          id?: string
          life_area_id?: string
          review_id?: string
          sort_order?: number
          task_id?: string | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_review_priorities_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_review_priorities_workspace_id_life_area_id_fkey"
            columns: ["workspace_id", "life_area_id"]
            isOneToOne: false
            referencedRelation: "life_areas"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "weekly_review_priorities_workspace_id_review_id_fkey"
            columns: ["workspace_id", "review_id"]
            isOneToOne: false
            referencedRelation: "weekly_reviews"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "weekly_review_priorities_workspace_id_task_id_fkey"
            columns: ["workspace_id", "task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      weekly_reviews: {
        Row: {
          avoided: string
          change_next: string
          completed_at: string
          created_at: string
          id: string
          stats_snapshot: NonNullable<Json>
          updated_at: string
          week_start: string
          went_well: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          avoided?: string
          change_next?: string
          completed_at?: string
          created_at?: string
          id?: string
          stats_snapshot?: NonNullable<Json>
          updated_at?: string
          week_start: string
          went_well?: string
          workspace_id: string
        }
        Update: {
          avoided?: string
          change_next?: string
          completed_at?: string
          created_at?: string
          id?: string
          stats_snapshot?: NonNullable<Json>
          updated_at?: string
          week_start?: string
          went_well?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "weekly_reviews_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      wins: {
        Row: {
          achieved_on: string
          created_at: string
          id: string
          life_area_id: string | null
          source: string
          source_id: string | null
          title: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          achieved_on: string
          created_at?: string
          id?: string
          life_area_id?: string | null
          source?: string
          source_id?: string | null
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          achieved_on?: string
          created_at?: string
          id?: string
          life_area_id?: string | null
          source?: string
          source_id?: string | null
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wins_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wins_workspace_id_life_area_id_fkey"
            columns: ["workspace_id", "life_area_id"]
            isOneToOne: false
            referencedRelation: "life_areas"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          role: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          role?: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          role?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          default_currency: string
          id: string
          name: string
          owner_id: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          default_currency?: string
          id?: string
          name: string
          owner_id: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          default_currency?: string
          id?: string
          name?: string
          owner_id?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      account_balances: {
        Row: {
          account_id: string | null
          balance_minor: string | null
          currency_code: string | null
          name: string | null
          type: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "financial_accounts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      book_progress: {
        Row: {
          author: string | null
          book_id: string | null
          finished_on: string | null
          goal_id: string | null
          life_area_id: string | null
          pages_last_7_days: number | null
          pages_per_day_30d: number | null
          percent: number | null
          rating: number | null
          started_on: string | null
          status: string | null
          title: string | null
          total_pages: number | null
          verdict: string | null
          workspace_id: string | null
          current_page: number | null
        }
        ComputedFields: never
        Relationships: []
      }
      finance_transactions: {
        Row: {
          account_id: string | null
          account_name: string | null
          amount_minor: string | null
          category_id: string | null
          category_name: string | null
          created_at: string | null
          currency_code: string | null
          id: string | null
          kind: string | null
          note: string | null
          occurred_on: string | null
          transfer_to_account_id: string | null
          transfer_to_account_name: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      savings_goals_progress: {
        Row: {
          balance_minor: string | null
          created_at: string | null
          currency_code: string | null
          id: string | null
          linked_account_id: string | null
          linked_account_name: string | null
          name: string | null
          target_date: string | null
          target_minor: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      goal_activity: {
        Row: {
          goal_id: string | null
          last_activity_at: string | null
          neglected: boolean | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "goals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      goal_progress: {
        Row: {
          goal_id: string | null
          item_count: number | null
          progress_percent: number | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "goals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      habit_stats_public: {
        Row: {
          habits_done: number | null
          habits_logged: number | null
          life_area_id: string | null
          log_date: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "habits_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "habits_workspace_id_life_area_id_fkey"
            columns: ["workspace_id", "life_area_id"]
            isOneToOne: false
            referencedRelation: "life_areas"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      habit_streaks: {
        Row: {
          current_streak: number | null
          habit_id: string | null
          longest_streak: number | null
          week_done: number | null
          week_target: number | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "habits_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      people_due: {
        Row: {
          archived_at: string | null
          contact_rhythm_days: number | null
          created_at: string | null
          due_on: string | null
          id: string | null
          last_contact_at: string | null
          name: string | null
          next_followup_at: string | null
          notes: string | null
          relationship_tag: string | null
          snoozed_until: string | null
          today: string | null
          updated_at: string | null
          workspace_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "people_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      balance_scores: {
        Args: { p_week_start: string }
        Returns: {
          balance_percent: number
          effort: number
          life_area_id: string
          workspace_id: string
        }[]
      }
      bootstrap_existing_workspace: {
        Args: { p_user_id: string }
        Returns: undefined
      }
      create_weekly_priority_tasks: {
        Args: { p_review_id: string }
        Returns: number
      }
      dashboard_overview:
        | { Args: Record<PropertyKey, never>; Returns: Json }
        | { Args: { p_week_start: string }; Returns: Json }
      habit_streaks_on: {
        Args: { p_today: string }
        Returns: {
          current_streak: number
          habit_id: string
          longest_streak: number
          week_done: number
          week_target: number
          workspace_id: string
        }[]
      }
      is_workspace_member: {
        Args: { p_workspace_id: string }
        Returns: boolean
      }
      log_interaction: {
        Args: {
          p_kind: string
          p_note?: string
          p_occurred_at?: string
          p_person_id: string
        }
        Returns: string
      }
      monthly_summary: {
        Args: { p_month?: string }
        Returns: {
          category_breakdown: Json
          expense_minor: string
          income_minor: string
          month_start: string
          net_minor: string
          savings_rate: number
          workspace_id: string
        }[]
      }
      roll_overdue_tasks: {
        Args: { p_today: string; p_workspace_id: string }
        Returns: number
      }
      save_weekly_review: {
        Args: {
          p_avoided: string
          p_change_next: string
          p_week_start: string
          p_went_well: string
        }
        Returns: string
      }
      seed_finance_categories: {
        Args: { p_workspace_id: string }
        Returns: undefined
      }
      set_book_status: {
        Args: {
          p_book_id: string
          p_finished_on?: string | null
          p_rating?: number | null
          p_status: string
          p_takeaway?: string | null
          p_verdict?: string | null
        }
        Returns: string
      }
      set_today_top3: {
        Args: { p_day: string; p_pin: boolean; p_task_id: string }
        Returns: string
      }
      weekly_book_reflections: {
        Args: { p_week_start: string }
        Returns: {
          life_area_id: string
          private_takeaways_count: number
          takeaway: string | null
          workspace_id: string
        }[]
      }
      valid_weekdays: { Args: { p_days: number[] }; Returns: boolean }
      weekly_stats: {
        Args: { p_week_start: string }
        Returns: {
          goals_moved: number
          goals_neglected: number
          habit_done: number
          habit_target: number
          life_area_id: string
          books_finished: number
          pages_read: number
          people_contacted_in_rhythm: number
          people_overdue: number
          tasks_completed: number
          tasks_open_overdue: number
          wins_count: number
          workspace_id: string
        }[]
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {},
  },
} as const
