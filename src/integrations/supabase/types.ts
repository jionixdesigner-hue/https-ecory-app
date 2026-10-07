export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5";
  };
  public: {
    Tables: {
      doctor_booking_events: { Row: { id: string; booking_id: string; kind: string; status: string; payment_status: string; note: string; appointment_date: string; appointment_time: string; previous_date: string | null; previous_time: string | null; created_at: string; }; Insert: never; Update: never; Relationships: [] };
      offers: { Row: { id: string; title_bn: string; title_en: string; description_bn: string; description_en: string; image: string; product_id: string | null; link: string; price: number | null; old_price: number | null; visible: boolean; sort: number; created_at: string; }; Insert: { title_bn: string; title_en?: string; description_bn?: string; description_en?: string; image?: string; product_id?: string | null; link?: string; price?: number | null; old_price?: number | null; visible?: boolean; sort?: number }; Update: { title_bn?: string; title_en?: string; description_bn?: string; description_en?: string; image?: string; product_id?: string | null; link?: string; price?: number | null; old_price?: number | null; visible?: boolean; sort?: number }; Relationships: [] };
      doctor_bookings: { Row: { id: string; user_id: string; doctor_id: string; patient_name: string; phone: string; address: string; consultation_mode: string; patient_age: number | null; concern: string; preferred_date: string; preferred_time: string; fee: number | null; status: string; payment_status: string; admin_note: string; created_at: string; }; Insert: { id: string; user_id: string; doctor_id: string; patient_name: string; phone: string; address: string; consultation_mode: string; patient_age: number | null; concern: string; preferred_date: string; preferred_time: string; fee: number | null; status: string; payment_status: string; admin_note: string; created_at: string; }; Update: { status?: string; payment_status?: string; admin_note?: string; preferred_date?: string; preferred_time?: string }; Relationships: [] };
      addresses: {
        Row: {
          address: string;
          area: string;
          created_at: string;
          id: string;
          is_default: boolean;
          label: string;
          name: string;
          phone: string;
          user_id: string;
        };
        Insert: {
          address: string;
          area?: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          label?: string;
          name: string;
          phone: string;
          user_id: string;
        };
        Update: {
          address?: string;
          area?: string;
          created_at?: string;
          id?: string;
          is_default?: boolean;
          label?: string;
          name?: string;
          phone?: string;
          user_id?: string;
        };
        Relationships: [];
      };
      audit_log: {
        Row: {
          action: string;
          actor: string | null;
          changes: Json;
          created_at: string;
          id: string;
          row_id: string;
          table_name: string;
        };
        Insert: {
          action: string;
          actor?: string | null;
          changes?: Json;
          created_at?: string;
          id?: string;
          row_id: string;
          table_name: string;
        };
        Update: {
          action?: string;
          actor?: string | null;
          changes?: Json;
          created_at?: string;
          id?: string;
          row_id?: string;
          table_name?: string;
        };
        Relationships: [];
      };
      banners: {
        Row: {
          image_en: string;
          alt_en: string;
          alt_bn: string;
          created_at: string;
          id: string;
          image: string;
          link: string;
          sort: number;
          visible: boolean;
        };
        Insert: {
          image_en?: string;
          alt_en?: string;
          alt_bn?: string;
          created_at?: string;
          id?: string;
          image: string;
          link?: string;
          sort?: number;
          visible?: boolean;
        };
        Update: {
          image_en?: string;
          alt_en?: string;
          alt_bn?: string;
          created_at?: string;
          id?: string;
          image?: string;
          link?: string;
          sort?: number;
          visible?: boolean;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          icon: string;
          key: string;
          name_bn: string;
          name_en: string;
          sort: number;
          visible: boolean;
        };
        Insert: {
          icon?: string;
          key: string;
          name_bn: string;
          name_en?: string;
          sort?: number;
          visible?: boolean;
        };
        Update: {
          icon?: string;
          key?: string;
          name_bn?: string;
          name_en?: string;
          sort?: number;
          visible?: boolean;
        };
        Relationships: [];
      };
      certifications: {
        Row: {
          title_en: string;
          issuer_en: string;
          scope_en: string;
          cert_no: string;
          created_at: string;
          doc_url: string;
          id: string;
          image: string;
          issuer: string;
          scope: string;
          sort: number;
          title: string;
          valid_until: string;
        };
        Insert: {
          title_en?: string;
          issuer_en?: string;
          scope_en?: string;
          cert_no?: string;
          created_at?: string;
          doc_url?: string;
          id?: string;
          image?: string;
          issuer?: string;
          scope?: string;
          sort?: number;
          title: string;
          valid_until?: string;
        };
        Update: {
          title_en?: string;
          issuer_en?: string;
          scope_en?: string;
          cert_no?: string;
          created_at?: string;
          doc_url?: string;
          id?: string;
          image?: string;
          issuer?: string;
          scope?: string;
          sort?: number;
          title?: string;
          valid_until?: string;
        };
        Relationships: [];
      };
      doctors: {
        Row: {
          availability: string;
          followup_fee: number | null;
          followup_days: number | null;
          patients_seen: number | null;
          joined_on: string | null;
          doctor_code: string;
          consultation_minutes: number | null;
          profile_reviews: Json;
          profile_clips: Json;
          in_person_fee: number | null;
          in_person_free: boolean;
          in_person_schedule: string;
          in_person_schedule_en: string;
          workplace: string;
          workplace_en: string;
          bmdc_number: string;
          bio_bn: string;
          bio_en: string;
          consultation_payment_url: string;
          consultation_fee: number | null;
          consultation_free: boolean;
          name_en: string;
          degree_en: string;
          experience_en: string;
          schedule_en: string;
          created_at: string;
          degree: string;
          experience: string;
          id: string;
          name: string;
          phone: string;
          photo: string;
          schedule: string;
          specialty_bn: string;
          specialty_en: string;
          whatsapp: string;
        };
        Insert: {
          availability?: string;
          followup_fee?: number | null;
          followup_days?: number | null;
          patients_seen?: number | null;
          joined_on?: string | null;
          doctor_code?: string;
          consultation_minutes?: number | null;
          profile_reviews?: Json;
          profile_clips?: Json;
          in_person_fee?: number | null;
          in_person_free?: boolean;
          in_person_schedule?: string;
          in_person_schedule_en?: string;
          workplace?: string;
          workplace_en?: string;
          bmdc_number?: string;
          bio_bn?: string;
          bio_en?: string;
          consultation_payment_url?: string;
          consultation_fee?: number | null;
          consultation_free?: boolean;
          name_en?: string;
          degree_en?: string;
          experience_en?: string;
          schedule_en?: string;
          created_at?: string;
          degree?: string;
          experience?: string;
          id?: string;
          name: string;
          phone?: string;
          photo?: string;
          schedule?: string;
          specialty_bn?: string;
          specialty_en?: string;
          whatsapp?: string;
        };
        Update: {
          availability?: string;
          followup_fee?: number | null;
          followup_days?: number | null;
          patients_seen?: number | null;
          joined_on?: string | null;
          doctor_code?: string;
          consultation_minutes?: number | null;
          profile_reviews?: Json;
          profile_clips?: Json;
          in_person_fee?: number | null;
          in_person_free?: boolean;
          in_person_schedule?: string;
          in_person_schedule_en?: string;
          workplace?: string;
          workplace_en?: string;
          bmdc_number?: string;
          bio_bn?: string;
          bio_en?: string;
          consultation_payment_url?: string;
          consultation_fee?: number | null;
          consultation_free?: boolean;
          name_en?: string;
          degree_en?: string;
          experience_en?: string;
          schedule_en?: string;
          created_at?: string;
          degree?: string;
          experience?: string;
          id?: string;
          name?: string;
          phone?: string;
          photo?: string;
          schedule?: string;
          specialty_bn?: string;
          specialty_en?: string;
          whatsapp?: string;
        };
        Relationships: [];
      };
      favourites: {
        Row: {
          created_at: string;
          id: string;
          product_id: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          product_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          product_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "favourites_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          address: string;
          area: string;
          code: string;
          created_at: string;
          customer_name: string;
          delivery_fee: number;
          id: string;
          items: Json;
          note: string | null;
          payment_method: string;
          phone: string;
          status: string;
          subtotal: number;
          total: number;
          tracking: string;
          trx_id: string | null;
          user_id: string | null;
        };
        Insert: {
          address: string;
          area: string;
          code: string;
          created_at?: string;
          customer_name: string;
          delivery_fee: number;
          id?: string;
          items: Json;
          note?: string | null;
          payment_method: string;
          phone: string;
          status?: string;
          subtotal: number;
          total: number;
          tracking?: string;
          trx_id?: string | null;
          user_id?: string | null;
        };
        Update: {
          address?: string;
          area?: string;
          code?: string;
          created_at?: string;
          customer_name?: string;
          delivery_fee?: number;
          id?: string;
          items?: Json;
          note?: string | null;
          payment_method?: string;
          phone?: string;
          status?: string;
          subtotal?: number;
          total?: number;
          tracking?: string;
          trx_id?: string | null;
          user_id?: string | null;
        };
        Relationships: [];
      };
      outlets: {
        Row: {
          name_en: string;
          address_en: string;
          address: string;
          id: string;
          map_url: string;
          name: string;
          phone: string;
          photo: string;
          sort: number;
          visible: boolean;
        };
        Insert: {
          name_en?: string;
          address_en?: string;
          address?: string;
          id?: string;
          map_url?: string;
          name: string;
          phone?: string;
          photo?: string;
          sort?: number;
          visible?: boolean;
        };
        Update: {
          name_en?: string;
          address_en?: string;
          address?: string;
          id?: string;
          map_url?: string;
          name?: string;
          phone?: string;
          photo?: string;
          sort?: number;
          visible?: boolean;
        };
        Relationships: [];
      };
      posts: {
        Row: {
          excerpt_en: string;
          body_bn: string;
          body_en: string;
          category: string;
          created_at: string;
          excerpt_bn: string;
          id: string;
          image: string;
          kind: string;
          reviewed_at: string | null;
          sources: string;
          status: string;
          title_bn: string;
          title_en: string;
        };
        Insert: {
          excerpt_en?: string;
          body_bn?: string;
          body_en?: string;
          category?: string;
          created_at?: string;
          excerpt_bn?: string;
          id?: string;
          image?: string;
          kind?: string;
          reviewed_at?: string | null;
          sources?: string;
          status?: string;
          title_bn: string;
          title_en?: string;
        };
        Update: {
          excerpt_en?: string;
          body_bn?: string;
          body_en?: string;
          category?: string;
          created_at?: string;
          excerpt_bn?: string;
          id?: string;
          image?: string;
          kind?: string;
          reviewed_at?: string | null;
          sources?: string;
          status?: string;
          title_bn?: string;
          title_en?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          purpose_bn: string;
          purpose_en: string;
          offer_text_en: string;
          best_selling: boolean;
          active: boolean;
          badges: Json;
          benefits_bn: string;
          benefits_en: string;
          category: string;
          category_key: string | null;
          caution_bn: string;
          caution_en: string;
          created_at: string;
          desc_bn: string;
          desc_en: string;
          featured: boolean;
          gallery: Json;
          id: string;
          image: string;
          in_stock: boolean;
          ingredients_bn: string;
          ingredients_en: string;
          manual_locked: boolean;
          name_bn: string;
          name_en: string;
          offer_text_bn: string;
          old_price: number | null;
          price: number;
          related: Json;
          short_bn: string;
          short_en: string;
          sku: string;
          sort: number;
          source_url: string;
          status: string;
          usage_bn: string;
          usage_en: string;
          variants: Json;
        };
        Insert: {
          purpose_bn?: string;
          purpose_en?: string;
          offer_text_en?: string;
          best_selling?: boolean;
          active?: boolean;
          badges?: Json;
          benefits_bn?: string;
          benefits_en?: string;
          category?: string;
          category_key?: string | null;
          caution_bn?: string;
          caution_en?: string;
          created_at?: string;
          desc_bn?: string;
          desc_en?: string;
          featured?: boolean;
          gallery?: Json;
          id?: string;
          image?: string;
          in_stock?: boolean;
          ingredients_bn?: string;
          ingredients_en?: string;
          manual_locked?: boolean;
          name_bn: string;
          name_en?: string;
          offer_text_bn?: string;
          old_price?: number | null;
          price: number;
          related?: Json;
          short_bn?: string;
          short_en?: string;
          sku?: string;
          sort?: number;
          source_url?: string;
          status?: string;
          usage_bn?: string;
          usage_en?: string;
          variants?: Json;
        };
        Update: {
          purpose_bn?: string;
          purpose_en?: string;
          offer_text_en?: string;
          best_selling?: boolean;
          active?: boolean;
          badges?: Json;
          benefits_bn?: string;
          benefits_en?: string;
          category?: string;
          category_key?: string | null;
          caution_bn?: string;
          caution_en?: string;
          created_at?: string;
          desc_bn?: string;
          desc_en?: string;
          featured?: boolean;
          gallery?: Json;
          id?: string;
          image?: string;
          in_stock?: boolean;
          ingredients_bn?: string;
          ingredients_en?: string;
          manual_locked?: boolean;
          name_bn?: string;
          name_en?: string;
          offer_text_bn?: string;
          old_price?: number | null;
          price?: number;
          related?: Json;
          short_bn?: string;
          short_en?: string;
          sku?: string;
          sort?: number;
          source_url?: string;
          status?: string;
          usage_bn?: string;
          usage_en?: string;
          variants?: Json;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          avatar: string;
          email: string;
          full_name: string;
          id: string;
          phone: string;
          updated_at: string;
        };
        Insert: {
          avatar?: string;
          email?: string;
          full_name?: string;
          id: string;
          phone?: string;
          updated_at?: string;
        };
        Update: {
          avatar?: string;
          email?: string;
          full_name?: string;
          id?: string;
          phone?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          text_en: string;
          name_en: string;
          aspect: string;
          created_at: string;
          hidden: boolean;
          id: string;
          media_type: string;
          media_url: string;
          name: string;
          product_id: string | null;
          rating: number | null;
          sort: number;
          source_url: string;
          text_bn: string;
        };
        Insert: {
          text_en?: string;
          name_en?: string;
          aspect?: string;
          created_at?: string;
          hidden?: boolean;
          id?: string;
          media_type?: string;
          media_url: string;
          name?: string;
          product_id?: string | null;
          rating?: number | null;
          sort?: number;
          source_url?: string;
          text_bn?: string;
        };
        Update: {
          text_en?: string;
          name_en?: string;
          aspect?: string;
          created_at?: string;
          hidden?: boolean;
          id?: string;
          media_type?: string;
          media_url?: string;
          name?: string;
          product_id?: string | null;
          rating?: number | null;
          sort?: number;
          source_url?: string;
          text_bn?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      site_settings: {
        Row: {
          ticker_bn: string;
          ticker_en: string;
          ticker_enabled: boolean;
          play_store_url: string;
          phone_auth_enabled: boolean;
          banner_image: string;
          banner_sub_bn: string;
          banner_sub_en: string;
          banner_title_bn: string;
          banner_title_en: string;
          bkash: string;
          email: string;
          facebook: string;
          fee_dhaka: number;
          fee_outside: number;
          free_delivery_min: number | null;
          home_sections: Json;
          id: number;
          imo: string;
          instagram: string;
          nagad: string;
          payments: Json;
          support_phone: string;
          tiktok: string;
          whatsapp: string;
          youtube: string;
        };
        Insert: {
          ticker_bn?: string;
          ticker_en?: string;
          ticker_enabled?: boolean;
          play_store_url?: string;
          phone_auth_enabled?: boolean;
          banner_image?: string;
          banner_sub_bn?: string;
          banner_sub_en?: string;
          banner_title_bn?: string;
          banner_title_en?: string;
          bkash?: string;
          email?: string;
          facebook?: string;
          fee_dhaka?: number;
          fee_outside?: number;
          free_delivery_min?: number | null;
          home_sections?: Json;
          id?: number;
          imo?: string;
          instagram?: string;
          nagad?: string;
          payments?: Json;
          support_phone?: string;
          tiktok?: string;
          whatsapp?: string;
          youtube?: string;
        };
        Update: {
          ticker_bn?: string;
          ticker_en?: string;
          ticker_enabled?: boolean;
          play_store_url?: string;
          phone_auth_enabled?: boolean;
          banner_image?: string;
          banner_sub_bn?: string;
          banner_sub_en?: string;
          banner_title_bn?: string;
          banner_title_en?: string;
          bkash?: string;
          email?: string;
          facebook?: string;
          fee_dhaka?: number;
          fee_outside?: number;
          free_delivery_min?: number | null;
          home_sections?: Json;
          id?: number;
          imo?: string;
          instagram?: string;
          nagad?: string;
          payments?: Json;
          support_phone?: string;
          tiktok?: string;
          whatsapp?: string;
          youtube?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Insert: {
          id?: string;
          role: Database["public"]["Enums"]["app_role"];
          user_id: string;
        };
        Update: {
          id?: string;
          role?: Database["public"]["Enums"]["app_role"];
          user_id?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      request_doctor_booking_mode: { Args: { p_doctor: string; p_name: string; p_phone: string; p_age: number | null; p_concern: string; p_date: string; p_time: string; p_address: string; p_mode: string }; Returns: string };
      cancel_doctor_booking: { Args: { p_booking: string }; Returns: boolean };
      request_doctor_booking: { Args: { p_doctor: string; p_name: string; p_phone: string; p_age: number | null; p_concern: string; p_date: string; p_time: string; p_address: string }; Returns: string };

      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      place_order: {
        Args: {
          _address: string;
          _area: string;
          _items: Json;
          _name: string;
          _note: string;
          _payment: string;
          _phone: string;
          _trx: string;
        };
        Returns: string;
      };
      track_order: {
        Args: { _code: string; _phone: string };
        Returns: {
          code: string;
          created_at: string;
          delivery_fee: number;
          items: Json;
          payment_method: string;
          status: string;
          total: number;
          tracking: string;
        }[];
      };
    };
    Enums: {
      app_role: "admin" | "user";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const;
