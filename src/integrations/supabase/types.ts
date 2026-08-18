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
      category_discounts: {
        Row: {
          category_id: string
          discount_pct: number
          is_active: boolean
          updated_at: string
        }
        Insert: {
          category_id: string
          discount_pct?: number
          is_active?: boolean
          updated_at?: string
        }
        Update: {
          category_id?: string
          discount_pct?: number
          is_active?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_discounts_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: true
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_markups: {
        Row: {
          category_id: string
          markup_pct: number
          updated_at: string
        }
        Insert: {
          category_id: string
          markup_pct?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          markup_pct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "category_markups_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: true
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_requests: {
        Row: {
          created_at: string
          distance_km: number | null
          driver_user_id: string | null
          dropoff_address: string
          dropoff_lat: number | null
          dropoff_lng: number | null
          fare: number | null
          id: string
          kind: Database["public"]["Enums"]["delivery_kind"]
          notes: string | null
          order_id: string | null
          passenger_count: number | null
          pickup_address: string
          pickup_lat: number | null
          pickup_lng: number | null
          raised_by_manager: boolean
          requester_user_id: string | null
          status: Database["public"]["Enums"]["delivery_status"]
          store_id: string | null
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        Insert: {
          created_at?: string
          distance_km?: number | null
          driver_user_id?: string | null
          dropoff_address: string
          dropoff_lat?: number | null
          dropoff_lng?: number | null
          fare?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["delivery_kind"]
          notes?: string | null
          order_id?: string | null
          passenger_count?: number | null
          pickup_address: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          raised_by_manager?: boolean
          requester_user_id?: string | null
          status?: Database["public"]["Enums"]["delivery_status"]
          store_id?: string | null
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Update: {
          created_at?: string
          distance_km?: number | null
          driver_user_id?: string | null
          dropoff_address?: string
          dropoff_lat?: number | null
          dropoff_lng?: number | null
          fare?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["delivery_kind"]
          notes?: string | null
          order_id?: string | null
          passenger_count?: number | null
          pickup_address?: string
          pickup_lat?: number | null
          pickup_lng?: number | null
          raised_by_manager?: boolean
          requester_user_id?: string | null
          status?: Database["public"]["Enums"]["delivery_status"]
          store_id?: string | null
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Relationships: [
          {
            foreignKeyName: "delivery_requests_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "delivery_requests_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      drivers: {
        Row: {
          current_lat: number | null
          current_lng: number | null
          status: Database["public"]["Enums"]["driver_status"]
          updated_at: string
          user_id: string
          vehicle_type: Database["public"]["Enums"]["vehicle_type"]
        }
        Insert: {
          current_lat?: number | null
          current_lng?: number | null
          status?: Database["public"]["Enums"]["driver_status"]
          updated_at?: string
          user_id: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Update: {
          current_lat?: number | null
          current_lng?: number | null
          status?: Database["public"]["Enums"]["driver_status"]
          updated_at?: string
          user_id?: string
          vehicle_type?: Database["public"]["Enums"]["vehicle_type"]
        }
        Relationships: []
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
        }
        Insert: {
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          total_price: number
          unit_price: number
        }
        Update: {
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          total_price?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_display"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer_name: string
          customer_phone: string | null
          customer_user_id: string | null
          id: string
          notes: string | null
          status: Database["public"]["Enums"]["order_status"]
          total_amount: number
        }
        Insert: {
          created_at?: string
          customer_name: string
          customer_phone?: string | null
          customer_user_id?: string | null
          id?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          total_amount?: number
        }
        Update: {
          created_at?: string
          customer_name?: string
          customer_phone?: string | null
          customer_user_id?: string | null
          id?: string
          notes?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          total_amount?: number
        }
        Relationships: []
      }
      platform_payout_account: {
        Row: {
          account_name: string | null
          account_number: string | null
          bank_branch: string | null
          bank_name: string | null
          created_at: string
          id: boolean
          momo_number: string | null
          momo_provider: string | null
          notes: string | null
          payout_method: string
          swift_code: string | null
          updated_at: string
        }
        Insert: {
          account_name?: string | null
          account_number?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          created_at?: string
          id?: boolean
          momo_number?: string | null
          momo_provider?: string | null
          notes?: string | null
          payout_method?: string
          swift_code?: string | null
          updated_at?: string
        }
        Update: {
          account_name?: string | null
          account_number?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          created_at?: string
          id?: boolean
          momo_number?: string | null
          momo_provider?: string | null
          notes?: string | null
          payout_method?: string
          swift_code?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          base_price: number
          category_id: string
          created_at: string
          description: string | null
          details: Json | null
          id: string
          image_url: string | null
          image_urls: string[]
          is_active: boolean | null
          low_stock_threshold: number | null
          name: string
          stock_quantity: number | null
          store_id: string
          updated_at: string
          vendor_user_id: string | null
        }
        Insert: {
          base_price: number
          category_id: string
          created_at?: string
          description?: string | null
          details?: Json | null
          id?: string
          image_url?: string | null
          image_urls?: string[]
          is_active?: boolean | null
          low_stock_threshold?: number | null
          name: string
          stock_quantity?: number | null
          store_id: string
          updated_at?: string
          vendor_user_id?: string | null
        }
        Update: {
          base_price?: number
          category_id?: string
          created_at?: string
          description?: string | null
          details?: Json | null
          id?: string
          image_url?: string | null
          image_urls?: string[]
          is_active?: boolean | null
          low_stock_threshold?: number | null
          name?: string
          stock_quantity?: number | null
          store_id?: string
          updated_at?: string
          vendor_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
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
          created_at: string
          email: string | null
          full_name: string
          is_active: boolean | null
          is_student: boolean
          phone: string | null
          student_id: string | null
          user_code: string
          user_id: string
          vendor_status: string
          wants_vendor: boolean
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          is_active?: boolean | null
          is_student?: boolean
          phone?: string | null
          student_id?: string | null
          user_code: string
          user_id: string
          vendor_status?: string
          wants_vendor?: boolean
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          is_active?: boolean | null
          is_student?: boolean
          phone?: string | null
          student_id?: string | null
          user_code?: string
          user_id?: string
          vendor_status?: string
          wants_vendor?: boolean
        }
        Relationships: []
      }
      service_categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_active: boolean | null
          name: string
          slug: string
          sort_order: number | null
          theme: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name: string
          slug: string
          sort_order?: number | null
          theme?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_active?: boolean | null
          name?: string
          slug?: string
          sort_order?: number | null
          theme?: string | null
        }
        Relationships: []
      }
      store_managers: {
        Row: {
          assigned_at: string
          store_id: string
          user_id: string
        }
        Insert: {
          assigned_at?: string
          store_id: string
          user_id: string
        }
        Update: {
          assigned_at?: string
          store_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_managers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_payout_accounts: {
        Row: {
          account_name: string | null
          account_number: string | null
          bank_branch: string | null
          bank_name: string | null
          created_at: string
          momo_number: string | null
          momo_provider: string | null
          notes: string | null
          payout_method: string
          store_id: string
          updated_at: string
        }
        Insert: {
          account_name?: string | null
          account_number?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          created_at?: string
          momo_number?: string | null
          momo_provider?: string | null
          notes?: string | null
          payout_method?: string
          store_id: string
          updated_at?: string
        }
        Update: {
          account_name?: string | null
          account_number?: string | null
          bank_branch?: string | null
          bank_name?: string | null
          created_at?: string
          momo_number?: string | null
          momo_provider?: string | null
          notes?: string | null
          payout_method?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_payout_accounts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_sales: {
        Row: {
          created_at: string
          id: string
          note: string | null
          product_id: string | null
          product_name: string
          quantity: number
          recorded_by: string | null
          sale_date: string
          store_id: string
          total_amount: number
          unit_price: number
        }
        Insert: {
          created_at?: string
          id?: string
          note?: string | null
          product_id?: string | null
          product_name: string
          quantity?: number
          recorded_by?: string | null
          sale_date?: string
          store_id: string
          total_amount?: number
          unit_price?: number
        }
        Update: {
          created_at?: string
          id?: string
          note?: string | null
          product_id?: string | null
          product_name?: string
          quantity?: number
          recorded_by?: string | null
          sale_date?: string
          store_id?: string
          total_amount?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "store_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_sales_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products_display"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_sales_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      stores: {
        Row: {
          category_id: string
          contact_phone: string | null
          created_at: string
          description: string | null
          id: string
          is_active: boolean | null
          location_address: string | null
          location_lat: number | null
          location_lng: number | null
          logo_url: string | null
          name: string
          slug: string
        }
        Insert: {
          category_id: string
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          logo_url?: string | null
          name: string
          slug: string
        }
        Update: {
          category_id?: string
          contact_phone?: string | null
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean | null
          location_address?: string | null
          location_lat?: number | null
          location_lng?: number | null
          logo_url?: string | null
          name?: string
          slug?: string
        }
        Relationships: [
          {
            foreignKeyName: "stores_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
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
    }
    Views: {
      products_display: {
        Row: {
          base_price: number | null
          category_id: string | null
          category_name: string | null
          category_slug: string | null
          created_at: string | null
          description: string | null
          details: Json | null
          discount_pct: number | null
          display_price: number | null
          id: string | null
          image_url: string | null
          image_urls: string[] | null
          is_active: boolean | null
          low_stock_threshold: number | null
          markup_pct: number | null
          name: string | null
          stock_quantity: number | null
          store_id: string | null
          store_name: string | null
          store_slug: string | null
          updated_at: string | null
          vendor_user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "service_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_approved_vendor: { Args: { _user_id: string }; Returns: boolean }
      manages_store: {
        Args: { _store_id: string; _user_id: string }
        Returns: boolean
      }
      next_user_code: {
        Args: { _role: Database["public"]["Enums"]["app_role"] }
        Returns: string
      }
      resolve_user_code: { Args: { _code: string }; Returns: string }
    }
    Enums: {
      app_role:
        | "admin"
        | "ceo"
        | "manager"
        | "supervisor"
        | "cashier"
        | "driver"
        | "customer"
        | "student_vendor"
      delivery_kind: "delivery" | "ride"
      delivery_status:
        | "pending"
        | "assigned"
        | "in_transit"
        | "delivered"
        | "cancelled"
      driver_status: "available" | "busy" | "offline"
      order_status:
        | "pending"
        | "confirmed"
        | "preparing"
        | "ready"
        | "out_for_delivery"
        | "completed"
        | "cancelled"
      vehicle_type: "bike" | "car" | "truck"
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
      app_role: [
        "admin",
        "ceo",
        "manager",
        "supervisor",
        "cashier",
        "driver",
        "customer",
        "student_vendor",
      ],
      delivery_kind: ["delivery", "ride"],
      delivery_status: [
        "pending",
        "assigned",
        "in_transit",
        "delivered",
        "cancelled",
      ],
      driver_status: ["available", "busy", "offline"],
      order_status: [
        "pending",
        "confirmed",
        "preparing",
        "ready",
        "out_for_delivery",
        "completed",
        "cancelled",
      ],
      vehicle_type: ["bike", "car", "truck"],
    },
  },
} as const
