import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { kirimNotifikasiWa } from "./notifikasi.server";

/** Kirim satu notifikasi WhatsApp. Hanya panitia dan super admin. */
export const kirimNotifikasi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    z
      .object({
        pendaftaranId: z.string().uuid(),
        jenis: z.enum(["terverifikasi", "perlu_perbaikan", "diterima", "lunas", "bukti_ditolak"]),
        paksa: z.boolean().optional(),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const [panitia, superAdmin] = await Promise.all([
      supabase.rpc("has_role", { _user_id: userId, _role: "panitia" }),
      supabase.rpc("has_role", { _user_id: userId, _role: "super_admin" }),
    ]);
    if (!(panitia.data === true || superAdmin.data === true)) {
      throw new Error("Hanya panitia yang dapat mengirim notifikasi.");
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return kirimNotifikasiWa(supabaseAdmin, {
      pendaftaranId: data.pendaftaranId,
      jenis: data.jenis,
      paksa: data.paksa ?? false,
      oleh: userId,
    });
  });
