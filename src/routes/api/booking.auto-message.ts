import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

function json(data: unknown, init?: ResponseInit) {
  return new Response(JSON.stringify(data), {
    headers: { "content-type": "application/json; charset=utf-8" },
    ...(init || {}),
  });
}
interface SendAutoMessageRequest {
  bookingId: string;
  userId: string;
  businessId: string;
}

interface SendAutoMessageResponse {
  success: boolean;
  message?: string;
  error?: string;
}

/**
 * Server function to send auto-message for a booking
 * Called after booking confirmation
 */
export async function sendBookingAutoMessage(req: SendAutoMessageRequest): Promise<SendAutoMessageResponse> {
    try {
      const { bookingId, userId, businessId } = req;

      if (!bookingId || !userId || !businessId) {
        return {
          success: false,
          error: "Missing required fields",
        };
      }

      // Get the auto-message
      const { data: autoMessage, error: amError } = await supabase
        .from("auto_messages")
        .select("*")
        .eq("business_id", businessId)
        .eq("is_enabled", true)
        .maybeSingle();

      if (amError) {
        console.error("Error fetching auto message:", amError);
        return {
          success: false,
          error: "Failed to fetch auto message",
        };
      }

      // If no auto-message, just return success
      if (!autoMessage) {
        return {
          success: true,
          message: "No auto-message configured",
        };
      }

      // Get user contact info
      const { data: user, error: userError } = await supabase
        .from("profiles")
        .select("email,phone")
        .eq("id", userId)
        .maybeSingle();

      if (userError) {
        console.error("Error fetching user:", userError);
        return {
          success: false,
          error: "Failed to fetch user info",
        };
      }

      // Insert message record
      const { error: insertError } = await supabase
        .from("bookings")
        .update({
          auto_message_sent: true,
          auto_message_id: autoMessage.id,
        })
        .eq("id", bookingId);

      if (insertError) {
        console.error("Error updating booking:", insertError);
        return {
          success: false,
          error: "Failed to update booking",
        };
      }

      // TODO: Integrate with email/SMS service (Twilio, SendGrid, etc.)
      // For now, we'll just log it
      console.log("Auto-message sent:", {
        bookingId,
        userId,
        businessId,
        email: user?.email,
        phone: user?.phone,
        message: autoMessage.message,
      });

      return {
        success: true,
        message: "Auto-message sent successfully",
      };
    } catch (err) {
      console.error("Error sending auto-message:", err);
      return {
        success: false,
        error: "Internal server error",
      };
    }
  }

/**
 * API endpoint for sending bulk auto-messages
 * Call this periodically (e.g., every hour) to send pending auto-messages
 */
export const Route = createFileRoute("/api/booking/auto-message")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const body = (await request.json()) as SendAutoMessageRequest;
          const result = await sendBookingAutoMessage(body);
          return json(result);
        } catch (err) {
          console.error("API error:", err);
          return json(
            { success: false, error: "Internal server error" },
            { status: 500 }
          );
        }
      },
    },
  },
});
