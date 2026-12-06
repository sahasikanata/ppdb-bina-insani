export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18";
  };
  public: {
    Tables: {
      berita: {
        Row: {
          created_at: string;
          dipublikasikan: boolean;
          id: string;
          isi: string;
          kategori: string;
          ringkas: string;
          slug: string;
          tanggal: string;
          updated_at: string;
          updated_by: string | null;
          judul: string;
        };
        Insert: {
          created_at?: string;
          dipublikasikan?: boolean;
          id?: string;
          isi: string;
          kategori: string;
          ringkas: string;
          slug: string;
          tanggal?: string;
          updated_at?: string;
          updated_by?: string | null;
          judul: string;
        };
        Update: {
          created_at?: string;
          dipublikasikan?: boolean;
          id?: string;
          isi?: string;
          kategori?: string;
          ringkas?: string;
          slug?: string;
          tanggal?: string;
          updated_at?: string;
          updated_by?: string | null;
          judul?: string;
        };
        Relationships: [];
      };
      konten_situs: {
        Row: {
          kunci: string;
          nilai: Json;
          updated_at: string;
          updated_by: string | null;
        };
        Insert: {
          kunci: string;
          nilai: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Update: {
          kunci?: string;
          nilai?: Json;
          updated_at?: string;
          updated_by?: string | null;
        };
        Relationships: [];
      };
      pembayaran: {
        Row: {
          bukti_path: string;
          catatan_panitia: string | null;
          catatan_pendaftar: string | null;
          created_at: string;
          dikonfirmasi_at: string | null;
          dikonfirmasi_oleh: string | null;
          id: string;
          jumlah: number;
          nama_file: string;
          pendaftaran_id: string;
          status: string;
          updated_at: string;
        };
        Insert: {
          bukti_path: string;
          catatan_panitia?: string | null;
          catatan_pendaftar?: string | null;
          created_at?: string;
          dikonfirmasi_at?: string | null;
          dikonfirmasi_oleh?: string | null;
          id?: string;
          jumlah: number;
          nama_file: string;
          pendaftaran_id: string;
          status?: string;
          updated_at?: string;
        };
        Update: {
          bukti_path?: string;
          catatan_panitia?: string | null;
          catatan_pendaftar?: string | null;
          created_at?: string;
          dikonfirmasi_at?: string | null;
          dikonfirmasi_oleh?: string | null;
          id?: string;
          jumlah?: number;
          nama_file?: string;
          pendaftaran_id?: string;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pembayaran_pendaftaran_id_fkey";
            columns: ["pendaftaran_id"];
            isOneToOne: true;
            referencedRelation: "pendaftaran";
            referencedColumns: ["id"];
          },
        ];
      };
      notifikasi_wa: {
        Row: {
          created_at: string;
          dikirim_oleh: string | null;
          galat: string | null;
          id: string;
          jenis: string;
          nomor: string;
          pendaftaran_id: string;
          pesan: string;
          status: string;
        };
        Insert: {
          created_at?: string;
          dikirim_oleh?: string | null;
          galat?: string | null;
          id?: string;
          jenis: string;
          nomor: string;
          pendaftaran_id: string;
          pesan: string;
          status: string;
        };
        Update: {
          created_at?: string;
          dikirim_oleh?: string | null;
          galat?: string | null;
          id?: string;
          jenis?: string;
          nomor?: string;
          pendaftaran_id?: string;
          pesan?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifikasi_wa_pendaftaran_id_fkey";
            columns: ["pendaftaran_id"];
            isOneToOne: false;
            referencedRelation: "pendaftaran";
            referencedColumns: ["id"];
          },
        ];
      };
      berkas_pendaftaran: {
        Row: {
          created_at: string;
          id: string;
          kode: string;
          mime_type: string;
          nama_file: string;
          pendaftaran_id: string;
          storage_path: string;
          ukuran: number;
          updated_at: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          kode: string;
          mime_type?: string;
          nama_file: string;
          pendaftaran_id: string;
          storage_path: string;
          ukuran?: number;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kode?: string;
          mime_type?: string;
          nama_file?: string;
          pendaftaran_id?: string;
          storage_path?: string;
          ukuran?: number;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "berkas_pendaftaran_kode_fkey";
            columns: ["kode"];
            isOneToOne: false;
            referencedRelation: "jenis_berkas";
            referencedColumns: ["kode"];
          },
          {
            foreignKeyName: "berkas_pendaftaran_pendaftaran_id_fkey";
            columns: ["pendaftaran_id"];
            isOneToOne: false;
            referencedRelation: "pendaftaran";
            referencedColumns: ["id"];
          },
        ];
      };
      gelombang: {
        Row: {
          created_at: string;
          dipublikasikan: boolean;
          id: string;
          kuota: number;
          mulai: string;
          nama: string;
          selesai: string;
          tahun_ajaran: string;
          tanggal_pengumuman: string | null;
          tanggal_seleksi: string | null;
          urutan: number;
        };
        Insert: {
          created_at?: string;
          dipublikasikan?: boolean;
          id?: string;
          kuota: number;
          mulai: string;
          nama: string;
          selesai: string;
          tahun_ajaran: string;
          tanggal_pengumuman?: string | null;
          tanggal_seleksi?: string | null;
          urutan: number;
        };
        Update: {
          created_at?: string;
          dipublikasikan?: boolean;
          id?: string;
          kuota?: number;
          mulai?: string;
          nama?: string;
          selesai?: string;
          tahun_ajaran?: string;
          tanggal_pengumuman?: string | null;
          tanggal_seleksi?: string | null;
          urutan?: number;
        };
        Relationships: [];
      };
      jenis_berkas: {
        Row: {
          aktif: boolean;
          keterangan: string | null;
          kode: string;
          maks_bytes: number;
          mime_types: string[];
          nama: string;
          panduan_pemeriksaan: string | null;
          urutan: number;
          wajib: boolean;
        };
        Insert: {
          aktif?: boolean;
          keterangan?: string | null;
          kode: string;
          maks_bytes: number;
          mime_types: string[];
          nama: string;
          panduan_pemeriksaan?: string | null;
          urutan?: number;
          wajib?: boolean;
        };
        Update: {
          aktif?: boolean;
          keterangan?: string | null;
          kode?: string;
          maks_bytes?: number;
          mime_types?: string[];
          nama?: string;
          panduan_pemeriksaan?: string | null;
          urutan?: number;
          wajib?: boolean;
        };
        Relationships: [];
      };
      pemeriksaan_berkas: {
        Row: {
          berkas_id: string;
          created_at: string;
          dimulai_at: string;
          id: string;
          kode_galat: string | null;
          model: string | null;
          pendaftaran_id: string;
          pesan_galat: string | null;
          ringkasan: string | null;
          selesai_at: string | null;
          sesuai: boolean | null;
          status: Database["public"]["Enums"]["status_pemeriksaan"];
          storage_path: string;
        };
        Insert: {
          berkas_id: string;
          created_at?: string;
          dimulai_at?: string;
          id?: string;
          kode_galat?: string | null;
          model?: string | null;
          pendaftaran_id: string;
          pesan_galat?: string | null;
          ringkasan?: string | null;
          selesai_at?: string | null;
          sesuai?: boolean | null;
          status?: Database["public"]["Enums"]["status_pemeriksaan"];
          storage_path: string;
        };
        Update: {
          berkas_id?: string;
          created_at?: string;
          dimulai_at?: string;
          id?: string;
          kode_galat?: string | null;
          model?: string | null;
          pendaftaran_id?: string;
          pesan_galat?: string | null;
          ringkasan?: string | null;
          selesai_at?: string | null;
          sesuai?: boolean | null;
          status?: Database["public"]["Enums"]["status_pemeriksaan"];
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "pemeriksaan_berkas_berkas_id_fkey";
            columns: ["berkas_id"];
            isOneToOne: true;
            referencedRelation: "berkas_pendaftaran";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "pemeriksaan_berkas_pendaftaran_id_fkey";
            columns: ["pendaftaran_id"];
            isOneToOne: false;
            referencedRelation: "pendaftaran";
            referencedColumns: ["id"];
          },
        ];
      };
      pendaftaran: {
        Row: {
          alamat: string | null;
          catatan_panitia: string | null;
          created_at: string;
          diajukan_at: string | null;
          gelombang_id: string;
          id: string;
          jenis_kelamin: Database["public"]["Enums"]["jenis_kelamin"] | null;
          kampus: string | null;
          nama_lengkap: string | null;
          nik: string | null;
          nim: string | null;
          nomor_pendaftaran: string | null;
          prodi: string | null;
          semester: number | null;
          status: Database["public"]["Enums"]["status_pendaftaran"];
          tahun_ajaran: string;
          tanggal_lahir: string | null;
          tempat_lahir: string | null;
          updated_at: string;
          user_id: string;
          wali_alamat: string | null;
          wali_hubungan: string | null;
          wali_nama: string | null;
          wali_telepon: string | null;
        };
        Insert: {
          alamat?: string | null;
          catatan_panitia?: string | null;
          created_at?: string;
          diajukan_at?: string | null;
          gelombang_id: string;
          id?: string;
          jenis_kelamin?: Database["public"]["Enums"]["jenis_kelamin"] | null;
          kampus?: string | null;
          nama_lengkap?: string | null;
          nik?: string | null;
          nim?: string | null;
          nomor_pendaftaran?: string | null;
          prodi?: string | null;
          semester?: number | null;
          status?: Database["public"]["Enums"]["status_pendaftaran"];
          tahun_ajaran: string;
          tanggal_lahir?: string | null;
          tempat_lahir?: string | null;
          updated_at?: string;
          user_id: string;
          wali_alamat?: string | null;
          wali_hubungan?: string | null;
          wali_nama?: string | null;
          wali_telepon?: string | null;
        };
        Update: {
          alamat?: string | null;
          catatan_panitia?: string | null;
          created_at?: string;
          diajukan_at?: string | null;
          gelombang_id?: string;
          id?: string;
          jenis_kelamin?: Database["public"]["Enums"]["jenis_kelamin"] | null;
          kampus?: string | null;
          nama_lengkap?: string | null;
          nik?: string | null;
          nim?: string | null;
          nomor_pendaftaran?: string | null;
          prodi?: string | null;
          semester?: number | null;
          status?: Database["public"]["Enums"]["status_pendaftaran"];
          tahun_ajaran?: string;
          tanggal_lahir?: string | null;
          tempat_lahir?: string | null;
          updated_at?: string;
          user_id?: string;
          wali_alamat?: string | null;
          wali_hubungan?: string | null;
          wali_nama?: string | null;
          wali_telepon?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "pendaftaran_gelombang_id_fkey";
            columns: ["gelombang_id"];
            isOneToOne: false;
            referencedRelation: "gelombang";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          email: string;
          id: string;
          nama: string;
          persetujuan_privasi_at: string | null;
          persetujuan_versi: string | null;
          updated_at: string;
          whatsapp: string;
        };
        Insert: {
          created_at?: string;
          email?: string;
          id: string;
          nama?: string;
          persetujuan_privasi_at?: string | null;
          persetujuan_versi?: string | null;
          updated_at?: string;
          whatsapp?: string;
        };
        Update: {
          created_at?: string;
          email?: string;
          id?: string;
          nama?: string;
          persetujuan_privasi_at?: string | null;
          persetujuan_versi?: string | null;
          updated_at?: string;
          whatsapp?: string;
        };
        Relationships: [];
      };
      riwayat_verifikasi: {
        Row: {
          catatan: string | null;
          created_at: string;
          id: string;
          oleh: string;
          pendaftaran_id: string;
          status_baru: Database["public"]["Enums"]["status_pendaftaran"];
          status_sebelum: Database["public"]["Enums"]["status_pendaftaran"];
        };
        Insert: {
          catatan?: string | null;
          created_at?: string;
          id?: string;
          oleh: string;
          pendaftaran_id: string;
          status_baru: Database["public"]["Enums"]["status_pendaftaran"];
          status_sebelum: Database["public"]["Enums"]["status_pendaftaran"];
        };
        Update: {
          catatan?: string | null;
          created_at?: string;
          id?: string;
          oleh?: string;
          pendaftaran_id?: string;
          status_baru?: Database["public"]["Enums"]["status_pendaftaran"];
          status_sebelum?: Database["public"]["Enums"]["status_pendaftaran"];
        };
        Relationships: [
          {
            foreignKeyName: "riwayat_verifikasi_pendaftaran_id_fkey";
            columns: ["pendaftaran_id"];
            isOneToOne: false;
            referencedRelation: "pendaftaran";
            referencedColumns: ["id"];
          },
        ];
      };
      temuan_berkas: {
        Row: {
          catatan_panitia: string | null;
          created_at: string;
          detail: string;
          ditinjau_at: string | null;
          ditinjau_oleh: string | null;
          id: string;
          judul: string;
          kategori: string;
          keputusan: Database["public"]["Enums"]["keputusan_temuan"];
          kode_berkas: string;
          pemeriksaan_id: string;
          pendaftaran_id: string;
          tingkat: string;
          urutan: number;
        };
        Insert: {
          catatan_panitia?: string | null;
          created_at?: string;
          detail?: string;
          ditinjau_at?: string | null;
          ditinjau_oleh?: string | null;
          id?: string;
          judul: string;
          kategori: string;
          keputusan?: Database["public"]["Enums"]["keputusan_temuan"];
          kode_berkas: string;
          pemeriksaan_id: string;
          pendaftaran_id: string;
          tingkat?: string;
          urutan?: number;
        };
        Update: {
          catatan_panitia?: string | null;
          created_at?: string;
          detail?: string;
          ditinjau_at?: string | null;
          ditinjau_oleh?: string | null;
          id?: string;
          judul?: string;
          kategori?: string;
          keputusan?: Database["public"]["Enums"]["keputusan_temuan"];
          kode_berkas?: string;
          pemeriksaan_id?: string;
          pendaftaran_id?: string;
          tingkat?: string;
          urutan?: number;
        };
        Relationships: [
          {
            foreignKeyName: "temuan_berkas_pemeriksaan_id_fkey";
            columns: ["pemeriksaan_id"];
            isOneToOne: false;
            referencedRelation: "pemeriksaan_berkas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "temuan_berkas_pendaftaran_id_fkey";
            columns: ["pendaftaran_id"];
            isOneToOne: false;
            referencedRelation: "pendaftaran";
            referencedColumns: ["id"];
          },
        ];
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
      ajukan_pendaftaran: {
        Args: { _id: string };
        Returns: {
          alamat: string | null;
          catatan_panitia: string | null;
          created_at: string;
          diajukan_at: string | null;
          gelombang_id: string;
          id: string;
          jenis_kelamin: Database["public"]["Enums"]["jenis_kelamin"] | null;
          kampus: string | null;
          nama_lengkap: string | null;
          nik: string | null;
          nim: string | null;
          nomor_pendaftaran: string | null;
          prodi: string | null;
          semester: number | null;
          status: Database["public"]["Enums"]["status_pendaftaran"];
          tahun_ajaran: string;
          tanggal_lahir: string | null;
          tempat_lahir: string | null;
          updated_at: string;
          user_id: string;
          wali_alamat: string | null;
          wali_hubungan: string | null;
          wali_nama: string | null;
          wali_telepon: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "pendaftaran";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      gelombang_dibuka: { Args: { _id: string }; Returns: boolean };
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"];
          _user_id: string;
        };
        Returns: boolean;
      };
      is_staff: { Args: { _user_id: string }; Returns: boolean };
      pendaftaran_validasi_format: {
        Args: { p: Database["public"]["Tables"]["pendaftaran"]["Row"] };
        Returns: undefined;
      };
      kirim_bukti_pembayaran: {
        Args: { _catatan: string; _nama_file: string; _path: string; _pendaftaran_id: string };
        Returns: Database["public"]["Tables"]["pembayaran"]["Row"];
      };
      putuskan_pembayaran: {
        Args: { _catatan: string; _id: string; _terima: boolean };
        Returns: Database["public"]["Tables"]["pembayaran"]["Row"];
      };
      ringkasan_pendaftar: {
        Args: { _gelombang?: string };
        Returns: { status: string; jumlah: number }[];
      };
      setujui_privasi: {
        Args: { _versi: string };
        Returns: undefined;
      };
      verifikasi_pendaftaran: {
        Args: {
          _catatan: string;
          _id: string;
          _status: Database["public"]["Enums"]["status_pendaftaran"];
        };
        Returns: {
          alamat: string | null;
          catatan_panitia: string | null;
          created_at: string;
          diajukan_at: string | null;
          gelombang_id: string;
          id: string;
          jenis_kelamin: Database["public"]["Enums"]["jenis_kelamin"] | null;
          kampus: string | null;
          nama_lengkap: string | null;
          nik: string | null;
          nim: string | null;
          nomor_pendaftaran: string | null;
          prodi: string | null;
          semester: number | null;
          status: Database["public"]["Enums"]["status_pendaftaran"];
          tahun_ajaran: string;
          tanggal_lahir: string | null;
          tempat_lahir: string | null;
          updated_at: string;
          user_id: string;
          wali_alamat: string | null;
          wali_hubungan: string | null;
          wali_nama: string | null;
          wali_telepon: string | null;
        };
        SetofOptions: {
          from: "*";
          to: "pendaftaran";
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
    };
    Enums: {
      app_role: "calon_santri" | "panitia" | "pimpinan" | "super_admin";
      jenis_kelamin: "L" | "P";
      keputusan_temuan: "menunggu" | "dikonfirmasi" | "diabaikan";
      status_pemeriksaan: "memproses" | "selesai" | "gagal";
      status_pendaftaran:
        | "draf"
        | "menunggu_verifikasi"
        | "perlu_perbaikan"
        | "terverifikasi"
        | "diterima"
        | "cadangan"
        | "tidak_diterima"
        | "terdaftar_ulang";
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
      app_role: ["calon_santri", "panitia", "pimpinan", "super_admin"],
      jenis_kelamin: ["L", "P"],
      keputusan_temuan: ["menunggu", "dikonfirmasi", "diabaikan"],
      status_pemeriksaan: ["memproses", "selesai", "gagal"],
      status_pendaftaran: [
        "draf",
        "menunggu_verifikasi",
        "perlu_perbaikan",
        "terverifikasi",
        "diterima",
        "cadangan",
        "tidak_diterima",
        "terdaftar_ulang",
      ],
    },
  },
} as const;
