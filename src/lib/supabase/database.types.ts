
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {

  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "goal_milestones": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"due_date": string | null,"goal_id": string,"id": string,"status": string,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"due_date"?: string | null,"goal_id": string,"id"?: string,"status"?: string,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"due_date"?: string | null,"goal_id"?: string,"id"?: string,"status"?: string,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "goal_milestones_workspace_id_goal_id_fkey"
      columns: ["workspace_id","goal_id"]
isOneToOne: false
      referencedRelation: "goal_activity"
      referencedColumns: ["workspace_id","goal_id"]
    },{
      foreignKeyName: "goal_milestones_workspace_id_goal_id_fkey"
      columns: ["workspace_id","goal_id"]
isOneToOne: false
      referencedRelation: "goal_progress"
      referencedColumns: ["workspace_id","goal_id"]
    },{
      foreignKeyName: "goal_milestones_workspace_id_goal_id_fkey"
      columns: ["workspace_id","goal_id"]
isOneToOne: false
      referencedRelation: "goals"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"goals": {
                  Row: {
                    "created_at": string,"current_value": number,"due_date": string,"id": string,"life_area_id": string,"metric_type": string,"parent_goal_id": string | null,"period_type": string,"start_date": string,"status": string,"target_value": number | null,"title": string,"unit": string | null,"updated_at": string,"why": string | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"current_value"?: number,"due_date": string,"id"?: string,"life_area_id": string,"metric_type"?: string,"parent_goal_id"?: string | null,"period_type": string,"start_date": string,"status"?: string,"target_value"?: number | null,"title": string,"unit"?: string | null,"updated_at"?: string,"why"?: string | null,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"current_value"?: number,"due_date"?: string,"id"?: string,"life_area_id"?: string,"metric_type"?: string,"parent_goal_id"?: string | null,"period_type"?: string,"start_date"?: string,"status"?: string,"target_value"?: number | null,"title"?: string,"unit"?: string | null,"updated_at"?: string,"why"?: string | null,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "goals_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "goals_workspace_id_life_area_id_fkey"
      columns: ["workspace_id","life_area_id"]
isOneToOne: false
      referencedRelation: "life_areas"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "goals_workspace_id_parent_goal_id_fkey"
      columns: ["workspace_id","parent_goal_id"]
isOneToOne: false
      referencedRelation: "goal_activity"
      referencedColumns: ["workspace_id","goal_id"]
    },{
      foreignKeyName: "goals_workspace_id_parent_goal_id_fkey"
      columns: ["workspace_id","parent_goal_id"]
isOneToOne: false
      referencedRelation: "goal_progress"
      referencedColumns: ["workspace_id","goal_id"]
    },{
      foreignKeyName: "goals_workspace_id_parent_goal_id_fkey"
      columns: ["workspace_id","parent_goal_id"]
isOneToOne: false
      referencedRelation: "goals"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"life_areas": {
                  Row: {
                    "color": string,"created_at": string,"id": string,"is_private": boolean,"key": string,"name": string,"sort_order": number,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "color"?: string,"created_at"?: string,"id"?: string,"is_private"?: boolean,"key": string,"name": string,"sort_order"?: number,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "color"?: string,"created_at"?: string,"id"?: string,"is_private"?: boolean,"key"?: string,"name"?: string,"sort_order"?: number,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "life_areas_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"full_name": string | null,"id": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"full_name"?: string | null,"id": string,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"full_name"?: string | null,"id"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                },"task_goal_links": {
                  Row: {
                    "created_at": string,"goal_id": string,"task_id": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"goal_id": string,"task_id": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"goal_id"?: string,"task_id"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "task_goal_links_workspace_id_goal_id_fkey"
      columns: ["workspace_id","goal_id"]
isOneToOne: false
      referencedRelation: "goal_activity"
      referencedColumns: ["workspace_id","goal_id"]
    },{
      foreignKeyName: "task_goal_links_workspace_id_goal_id_fkey"
      columns: ["workspace_id","goal_id"]
isOneToOne: false
      referencedRelation: "goal_progress"
      referencedColumns: ["workspace_id","goal_id"]
    },{
      foreignKeyName: "task_goal_links_workspace_id_goal_id_fkey"
      columns: ["workspace_id","goal_id"]
isOneToOne: false
      referencedRelation: "goals"
      referencedColumns: ["workspace_id","id"]
    },{
      foreignKeyName: "task_goal_links_workspace_id_task_id_fkey"
      columns: ["workspace_id","task_id"]
isOneToOne: false
      referencedRelation: "tasks"
      referencedColumns: ["workspace_id","id"]
    }
                  ]
                },"tasks": {
                  Row: {
                    "completed_at": string | null,"created_at": string,"due_date": string | null,"estimate_min": number | null,"id": string,"is_top3_for": string | null,"notes": string | null,"priority": string,"roll_count": number,"status": string,"title": string,"updated_at": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "completed_at"?: string | null,"created_at"?: string,"due_date"?: string | null,"estimate_min"?: number | null,"id"?: string,"is_top3_for"?: string | null,"notes"?: string | null,"priority"?: string,"roll_count"?: number,"status"?: string,"title": string,"updated_at"?: string,"workspace_id": string
                  }
                  Update: {
                    "completed_at"?: string | null,"created_at"?: string,"due_date"?: string | null,"estimate_min"?: number | null,"id"?: string,"is_top3_for"?: string | null,"notes"?: string | null,"priority"?: string,"roll_count"?: number,"status"?: string,"title"?: string,"updated_at"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "tasks_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspace_members": {
                  Row: {
                    "created_at": string,"role": string,"updated_at": string,"user_id": string,"workspace_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"role"?: string,"updated_at"?: string,"user_id": string,"workspace_id": string
                  }
                  Update: {
                    "created_at"?: string,"role"?: string,"updated_at"?: string,"user_id"?: string,"workspace_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "workspace_members_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"workspaces": {
                  Row: {
                    "created_at": string,"default_currency": string,"id": string,"name": string,"owner_id": string,"timezone": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"default_currency"?: string,"id"?: string,"name": string,"owner_id": string,"timezone"?: string,"updated_at"?: string
                  }
                  Update: {
                    "created_at"?: string,"default_currency"?: string,"id"?: string,"name"?: string,"owner_id"?: string,"timezone"?: string,"updated_at"?: string
                  }
                  Relationships: [

                  ]
                }
          }
          Views: {
            "goal_activity": {
                  Row: {
                    "goal_id": string,"last_activity_at": string | null,"neglected": boolean | null,"workspace_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "goals_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                },"goal_progress": {
                  Row: {
                    "goal_id": string,"item_count": number,"progress_percent": number,"workspace_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "goals_workspace_id_fkey"
      columns: ["workspace_id"]
isOneToOne: false
      referencedRelation: "workspaces"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "bootstrap_existing_workspace":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"is_workspace_member":
{ Args: { "p_workspace_id": string }; Returns: boolean
                           },
"roll_overdue_tasks":
{ Args: { "p_today": string,"p_workspace_id": string }; Returns: number
                           },
"set_today_top3":
{ Args: { "p_day": string,"p_pin": boolean,"p_task_id": string }; Returns: string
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {

          }
        },"public": {
          Enums: {

          }
        }
} as const
