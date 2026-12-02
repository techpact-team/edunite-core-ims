import { createServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";

/**
 * acceptMyInvitation — marks the calling user's pending invitation as
 * accepted and activates their staff auth binding.
 *
 * Called on sign-in so that when a user accepts an invitation (by clicking
 * the secure link and setting a password), the invitation record is updated
 * to "accepted" and the binding's is_active flag is set to true — unlocking
 * every workflow feature gated on an active staff binding.
 */
export const acceptMyInvitationFn = createServerFn({ method: "POST" }).handler(
  async () => {
    const { error } = await supabase.rpc("accept_my_invitation");
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  },
);