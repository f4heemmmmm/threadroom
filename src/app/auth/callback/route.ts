import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { ROUTES } from "@/constants";

const VALID_OTP_TYPES = ["email", "magiclink"] as const;
type OtpType = (typeof VALID_OTP_TYPES)[number];

function isValidOtpType(type: string | null): type is OtpType {
  return type !== null && VALID_OTP_TYPES.includes(type as OtpType);
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const token_hash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  const next = searchParams.get("next") ?? ROUTES.HOME;

  const supabase = await createClient();

  // Handle PKCE flow (code exchange)
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Handle magic link / email OTP flow (token_hash + type)
  if (token_hash && isValidOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash,
      type,
    });

    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // return the user to an error page with instructions
  return NextResponse.redirect(`${origin}${ROUTES.AUTH.ERROR}`);
}
