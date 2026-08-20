import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { mobileNumber } = await req.json();

    if (!mobileNumber || typeof mobileNumber !== "string") {
      return new Response(
        JSON.stringify({ error: "Mobile number is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Validate mobile number format (10-15 digits)
    const sanitizedMobile = mobileNumber.replace(/[^0-9]/g, "");
    if (sanitizedMobile.length < 10 || sanitizedMobile.length > 15) {
      return new Response(
        JSON.stringify({ error: "Invalid mobile number format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Use service role to bypass RLS
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check for existing waiver from TODAY (pending or checked-in) for this mobile
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    // First check for checked-in waiver today (higher priority - already playing)
    const { data: checkedInWaiver } = await supabase
      .from("waivers")
      .select("waiver_code, guardian_name, mobile_number, accompanied_by, participants, status")
      .eq("mobile_number", sanitizedMobile)
      .eq("status", "checked_in")
      .gte("created_at", todayStart.toISOString())
      .lte("created_at", todayEnd.toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Then check for pending waiver today
    const { data: pendingWaiver } = await supabase
      .from("waivers")
      .select("waiver_code, guardian_name, mobile_number, accompanied_by, participants, status")
      .eq("mobile_number", sanitizedMobile)
      .eq("status", "pending")
      .gte("created_at", todayStart.toISOString())
      .lte("created_at", todayEnd.toISOString())
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // Prefer checked-in waiver over pending (they're already playing)
    const existingWaiver = checkedInWaiver || pendingWaiver;

    // Get the most recent waiver for this mobile number (for pre-fill)
    const { data, error } = await supabase
      .from("waivers")
      .select("guardian_name, mobile_number, accompanied_by, participants, card_number")
      .eq("mobile_number", sanitizedMobile)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      // No previous waiver found - not an error, just no data
      return new Response(
        JSON.stringify({ found: false, existingWaiverCode: null, existingWaiverStatus: null }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Return the found data (excluding sensitive fields like signature)
    // Include existing waiver info if one exists today (pending or checked-in)
    return new Response(
      JSON.stringify({
        found: true,
        guardianName: data.guardian_name,
        accompaniedBy: data.accompanied_by,
        participants: existingWaiver?.participants || data.participants,
        cardNumber: data.card_number || null,
        existingWaiverCode: existingWaiver?.waiver_code || null,
        existingWaiverStatus: existingWaiver?.status || null,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in lookup-by-mobile:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
