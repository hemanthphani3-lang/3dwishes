/**
 * Typed PostgreSQL Database Schema Definitions for Supabase Client
 * Matches supabase/migrations/20261125000000_core_schema.sql
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          avatar_config: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          avatar_config?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          avatar_config?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      templates: {
        Row: {
          id: string;
          slug: string;
          name: string;
          description: string | null;
          category: string;
          visual_style: string;
          version: number;
          scene_config: Json;
          thumbnail_path: string | null;
          max_objects: number;
          max_visitors: number;
          status: 'draft' | 'published' | 'archived';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name: string;
          description?: string | null;
          category: string;
          visual_style: string;
          version?: number;
          scene_config: Json;
          thumbnail_path?: string | null;
          max_objects?: number;
          max_visitors?: number;
          status?: 'draft' | 'published' | 'archived';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          slug?: string;
          name?: string;
          description?: string | null;
          category?: string;
          visual_style?: string;
          version?: number;
          scene_config?: Json;
          thumbnail_path?: string | null;
          max_objects?: number;
          max_visitors?: number;
          status?: 'draft' | 'published' | 'archived';
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      experiences: {
        Row: {
          id: string;
          creator_id: string;
          template_id: string;
          title: string;
          description: string | null;
          status: 'draft' | 'published' | 'archived' | 'deleted';
          current_version_id: string | null;
          draft_scene: Json | null;
          max_visitors: number;
          voice_enabled: boolean;
          created_at: string;
          updated_at: string;
          published_at: string | null;
        };
        Insert: {
          id?: string;
          creator_id: string;
          template_id: string;
          title: string;
          description?: string | null;
          status?: 'draft' | 'published' | 'archived' | 'deleted';
          current_version_id?: string | null;
          draft_scene?: Json | null;
          max_visitors?: number;
          voice_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
        };
        Update: {
          id?: string;
          creator_id?: string;
          template_id?: string;
          title?: string;
          description?: string | null;
          status?: 'draft' | 'published' | 'archived' | 'deleted';
          current_version_id?: string | null;
          draft_scene?: Json | null;
          max_visitors?: number;
          voice_enabled?: boolean;
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'experiences_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'experiences_template_id_fkey';
            columns: ['template_id'];
            isOneToOne: false;
            referencedRelation: 'templates';
            referencedColumns: ['id'];
          },
        ];
      };
      experience_versions: {
        Row: {
          id: string;
          experience_id: string;
          version_number: number;
          scene_data: Json;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          experience_id: string;
          version_number: number;
          scene_data: Json;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          experience_id?: string;
          version_number?: number;
          scene_data?: Json;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'experience_versions_experience_id_fkey';
            columns: ['experience_id'];
            isOneToOne: false;
            referencedRelation: 'experiences';
            referencedColumns: ['id'];
          },
        ];
      };
      experience_assets: {
        Row: {
          id: string;
          experience_id: string;
          owner_id: string;
          asset_type: 'image' | 'audio';
          storage_path: string;
          mime_type: string;
          file_size: number;
          metadata: Json;
          processing_status: 'pending' | 'processing' | 'ready' | 'failed';
          created_at: string;
        };
        Insert: {
          id?: string;
          experience_id: string;
          owner_id: string;
          asset_type: 'image' | 'audio';
          storage_path: string;
          mime_type: string;
          file_size: number;
          metadata?: Json;
          processing_status?: 'pending' | 'processing' | 'ready' | 'failed';
          created_at?: string;
        };
        Update: {
          id?: string;
          experience_id?: string;
          owner_id?: string;
          asset_type?: 'image' | 'audio';
          storage_path?: string;
          mime_type?: string;
          file_size?: number;
          metadata?: Json;
          processing_status?: 'pending' | 'processing' | 'ready' | 'failed';
          created_at?: string;
        };
        Relationships: [];
      };
      invitations: {
        Row: {
          id: string;
          experience_id: string;
          code_hash: string;
          token_hash: string;
          status: 'active' | 'revoked';
          expires_at: string | null;
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          experience_id: string;
          code_hash: string;
          token_hash: string;
          status?: 'active' | 'revoked';
          expires_at?: string | null;
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          experience_id?: string;
          code_hash?: string;
          token_hash?: string;
          status?: 'active' | 'revoked';
          expires_at?: string | null;
          created_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      experience_visitors: {
        Row: {
          id: string;
          experience_id: string;
          user_id: string;
          first_joined_at: string;
          last_joined_at: string;
          total_visits: number;
        };
        Insert: {
          id?: string;
          experience_id: string;
          user_id: string;
          first_joined_at?: string;
          last_joined_at?: string;
          total_visits?: number;
        };
        Update: {
          id?: string;
          experience_id?: string;
          user_id?: string;
          first_joined_at?: string;
          last_joined_at?: string;
          total_visits?: number;
        };
        Relationships: [];
      };
      experience_messages: {
        Row: {
          id: string;
          experience_id: string;
          sender_id: string;
          content: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          experience_id: string;
          sender_id: string;
          content: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          experience_id?: string;
          sender_id?: string;
          content?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      experience_permissions: {
        Row: {
          id: string;
          experience_id: string;
          user_id: string;
          permission: 'blocked' | 'muted';
          created_by: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          experience_id: string;
          user_id: string;
          permission: 'blocked' | 'muted';
          created_by: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          experience_id?: string;
          user_id?: string;
          permission?: 'blocked' | 'muted';
          created_by?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      reports_and_moderation: {
        Row: {
          id: string;
          reporter_id: string;
          experience_id: string | null;
          reported_user_id: string | null;
          report_type: string;
          description: string | null;
          status: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
          created_at: string;
        };
        Insert: {
          id?: string;
          reporter_id: string;
          experience_id?: string | null;
          reported_user_id?: string | null;
          report_type: string;
          description?: string | null;
          status?: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
          created_at?: string;
        };
        Update: {
          id?: string;
          reporter_id?: string;
          experience_id?: string | null;
          reported_user_id?: string | null;
          report_type?: string;
          description?: string | null;
          status?: 'pending' | 'reviewing' | 'resolved' | 'dismissed';
          created_at?: string;
        };
        Relationships: [];
      };
      experience_interactions: {
        Row: {
          id: string;
          experience_id: string;
          user_id: string;
          object_id: string;
          interaction_type: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          experience_id: string;
          user_id: string;
          object_id: string;
          interaction_type: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          experience_id?: string;
          user_id?: string;
          object_id?: string;
          interaction_type?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      experience_bookmarks: {
        Row: {
          id: string;
          user_id: string;
          experience_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          experience_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          experience_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      avatar_presets: {
        Row: {
          id: string;
          preset_key: string;
          name: string;
          config: Json;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          preset_key: string;
          name: string;
          config: Json;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          preset_key?: string;
          name?: string;
          config?: Json;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      asset_processing_jobs: {
        Row: {
          id: string;
          asset_id: string;
          job_type: string;
          status: 'queued' | 'processing' | 'completed' | 'failed';
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          asset_id: string;
          job_type: string;
          status?: 'queued' | 'processing' | 'completed' | 'failed';
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          asset_id?: string;
          job_type?: string;
          status?: 'queued' | 'processing' | 'completed' | 'failed';
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          target_type: string;
          target_id: string;
          metadata: Json | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          target_type: string;
          target_id: string;
          metadata?: Json | null;
          ip_address?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          actor_id?: string | null;
          action?: string;
          target_type?: string;
          target_id?: string;
          metadata?: Json | null;
          ip_address?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      platform_settings: {
        Row: {
          id: string;
          setting_key: string;
          setting_value: Json;
          description: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          setting_key: string;
          setting_value: Json;
          description?: string | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          setting_key?: string;
          setting_value?: Json;
          description?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
