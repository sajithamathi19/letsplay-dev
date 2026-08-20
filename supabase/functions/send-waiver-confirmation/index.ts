const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");

// Get allowed origins from environment or use default
const ALLOWED_ORIGINS = [
  "https://id-preview--68212390-854d-4f9a-837e-39c9f0f762e1.lovable.app",
  "https://trampoline.lovable.app",
  "https://lovable.dev",
  "http://localhost:5173",
  "http://localhost:3000",
];

const getCorsHeaders = (origin: string | null): Record<string, string> => {
  const allowedOrigin = origin && ALLOWED_ORIGINS.some(allowed => 
    origin === allowed || origin.endsWith('.lovable.app')
  ) ? origin : ALLOWED_ORIGINS[0];

  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
};

// --- In-memory rate limiter ---
const RATE_LIMIT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const RATE_LIMIT_MAX = 5; // max emails per window per key

interface RateEntry { count: number; resetAt: number; }
const rateLimitMap = new Map<string, RateEntry>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  entry.count++;
  if (entry.count > RATE_LIMIT_MAX) return true;
  return false;
}

// Periodically clean up stale entries (every 100 requests)
let requestCounter = 0;
function maybeCleanup() {
  requestCounter++;
  if (requestCounter % 100 !== 0) return;
  const now = Date.now();
  for (const [key, entry] of rateLimitMap) {
    if (now > entry.resetAt) rateLimitMap.delete(key);
  }
}

// --- Types & Validation ---
interface Participant {
  name: string;
  age: number;
  weight: number;
  gender: string;
  dressColor: string;
  duration: number;
}

interface WaiverEmailRequest {
  parentEmail: string;
  guardianName: string;
  mobileNumber: string;
  participants: Participant[];
  submittedAt: string;
}

const validateRequest = (data: WaiverEmailRequest): { valid: boolean; error?: string } => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!data.parentEmail || !emailRegex.test(data.parentEmail) || data.parentEmail.length > 254) {
    return { valid: false, error: "Invalid email address" };
  }
  if (!data.guardianName || data.guardianName.length > 100 || !/^[a-zA-Z\s'-]+$/.test(data.guardianName)) {
    return { valid: false, error: "Invalid guardian name" };
  }
  if (!data.mobileNumber || !/^[0-9]{10,15}$/.test(data.mobileNumber)) {
    return { valid: false, error: "Invalid mobile number" };
  }
  if (!Array.isArray(data.participants) || data.participants.length === 0 || data.participants.length > 50) {
    return { valid: false, error: "Invalid participants" };
  }
  for (const p of data.participants) {
    if (!p.name || p.name.length > 100) return { valid: false, error: "Invalid participant name" };
    if (typeof p.age !== 'number' || p.age < 1 || p.age > 99) return { valid: false, error: "Invalid participant age" };
    if (typeof p.weight !== 'number' || p.weight < 10 || p.weight > 200) return { valid: false, error: "Invalid participant weight" };
  }
  return { valid: true };
};

const escapeHtml = (text: string): string => {
  const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
  return text.replace(/[&<>"']/g, (m) => map[m]);
};

Deno.serve(async (req: Request): Promise<Response> => {
  const origin = req.headers.get("origin");
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }

  try {
    const data: WaiverEmailRequest = await req.json();

    // Validate input
    const validation = validateRequest(data);
    if (!validation.valid) {
      return new Response(
        JSON.stringify({ error: validation.error }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Rate limit by email address
    maybeCleanup();
    if (isRateLimited(data.parentEmail.toLowerCase())) {
      console.warn("Rate limited:", data.parentEmail);
      return new Response(
        JSON.stringify({ error: "Too many requests. Please try again later." }),
        { status: 429, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { parentEmail, guardianName, mobileNumber, participants, submittedAt } = data;

    console.log("Sending waiver confirmation to:", parentEmail);

    const participantRows = participants.map((p, i) => `
      <tr>
        <td style="padding: 8px; border: 1px solid #ddd;">${i + 1}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(p.name)}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${p.age}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${p.weight} kg</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(p.gender)}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${escapeHtml(p.dressColor)}</td>
        <td style="padding: 8px; border: 1px solid #ddd;">${p.duration} min</td>
      </tr>
    `).join('');

    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Waiver Confirmation - LETSPLAY Trampoline</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 20px; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; text-align: center;">🎉 LETSPLAY Trampoline</h1>
            <p style="color: rgba(255,255,255,0.9); text-align: center; margin: 10px 0 0 0;">Waiver Confirmation</p>
          </div>
          
          <div style="background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; border: 1px solid #ddd; border-top: none;">
            <h2 style="color: #333; margin-top: 0;">Hello ${escapeHtml(guardianName)},</h2>
            
            <p>Thank you for signing the waiver form at LETSPLAY Trampoline. Here are the details of your submission:</p>
            
            <div style="background: white; padding: 15px; border-radius: 8px; margin: 15px 0;">
              <p><strong>Guardian/Parent:</strong> ${escapeHtml(guardianName)}</p>
              <p><strong>Mobile:</strong> ${escapeHtml(mobileNumber)}</p>
              <p><strong>Date:</strong> ${new Date(submittedAt).toLocaleString()}</p>
            </div>
            
            <h3 style="color: #667eea;">Participants</h3>
            <table style="width: 100%; border-collapse: collapse; margin: 10px 0;">
              <thead>
                <tr style="background: #667eea; color: white;">
                  <th style="padding: 8px; border: 1px solid #ddd;">#</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">Name</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">Age</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">Weight</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">Gender</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">Dress</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">Duration</th>
                </tr>
              </thead>
              <tbody>
                ${participantRows}
              </tbody>
            </table>
            
            <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #ffc107;">
              <h4 style="color: #856404; margin: 0 0 10px 0;">📋 Agreed Terms & Conditions</h4>
              <ul style="margin: 0; padding-left: 20px; color: #856404;">
                <li>All participants must follow safety guidelines</li>
                <li>Guardian is responsible for the safety of children</li>
                <li>No food or drinks inside the trampoline area</li>
                <li>Management is not responsible for personal belongings</li>
                <li>Participants jump at their own risk</li>
              </ul>
            </div>
            
            <p style="color: #666; font-size: 14px; margin-top: 20px;">
              This email serves as confirmation that you have read, understood, and agreed to the above terms and conditions.
            </p>
            
            <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
            
            <p style="color: #999; font-size: 12px; text-align: center;">
              LETSPLAY Trampoline | Have fun, stay safe! 🎈
            </p>
          </div>
        </body>
      </html>
    `;

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "LETSPLAY Trampoline <onboarding@resend.dev>",
        to: [parentEmail],
        cc: ["info@ji5.co.in"],
        subject: "Waiver Confirmation - LETSPLAY Trampoline",
        html: emailHtml,
      }),
    });

    const responseData = await res.json();

    if (!res.ok) {
      console.error("Resend API error:", responseData);
      throw new Error(responseData.message || "Failed to send email");
    }

    console.log("Email sent successfully:", responseData);

    return new Response(JSON.stringify(responseData), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    console.error("Error in send-waiver-confirmation function:", errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } },
    );
  }
});
