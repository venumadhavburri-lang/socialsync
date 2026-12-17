
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "@/app/lib/supabase-server";
import { encryptToken } from "@/app/lib/meta-crypto";

const GRAPH_VERSION = "v27.0";

type MetaPage = {
  id: string;
  name: string;
  access_token: string;
  instagram_business_account?: {
    id: string;
    username?: string;
  } | null;
};

export async function GET(request: NextRequest) {
  const cookieStore = await cookies();

  const savedState = cookieStore.get("meta_oauth_state")?.value;
  const returnedState = request.nextUrl.searchParams.get("state");
  const code = request.nextUrl.searchParams.get("code");
  const metaError = request.nextUrl.searchParams.get("error");

  const appId = process.env.META_APP_ID;
  const appSecret = process.env.META_APP_SECRET;
  const redirectUri = process.env.META_REDIRECT_URI;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  const fail = (message: string) => {
    console.error("Meta callback error:", message);

    const response = NextResponse.redirect(
      new URL("/?meta=error", request.url)
    );

    response.cookies.delete("meta_oauth_state");
    return response;
  };

  if (metaError) {
    return fail("Meta authorization was cancelled or rejected.");
  }

  if (
    !savedState ||
    !returnedState ||
    savedState !== returnedState
  ) {
    return fail("Invalid OAuth state.");
  }

  if (
    !code ||
    !appId ||
    !appSecret ||
    !redirectUri ||
    !supabaseUrl ||
    !serviceRoleKey
  ) {
    return fail("Missing OAuth or Supabase server configuration.");
  }

  try {
    // 1. Identify the logged-in SocialSync user.
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return fail("Please log in to SocialSync before connecting Meta.");
    }

    // 2. Exchange the authorization code for a Meta access token.
    const tokenParams = new URLSearchParams({
      client_id: appId,
      client_secret: appSecret,
      redirect_uri: redirectUri,
      code,
    });

    const tokenResponse = await fetch(
      `https://graph.facebook.com/${GRAPH_VERSION}/oauth/access_token?${tokenParams}`,
      { cache: "no-store" }
    );

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || !tokenData.access_token) {
      console.error("Meta token exchange failed:", tokenData.error);
      return fail("Meta token exchange failed.");
    }

    const userAccessToken = tokenData.access_token as string;

    // 3. Retrieve Facebook Pages and their linked Instagram accounts.
    const pagesUrl = new URL(
      `https://graph.facebook.com/${GRAPH_VERSION}/me/accounts`
    );

    pagesUrl.searchParams.set(
      "fields",
      "id,name,access_token,instagram_business_account{id,username}"
    );
    pagesUrl.searchParams.set("access_token", userAccessToken);

    const pagesResponse = await fetch(pagesUrl.toString(), {
      cache: "no-store",
    });

    const pagesData = await pagesResponse.json();

    if (!pagesResponse.ok || !Array.isArray(pagesData.data)) {
      console.error("Meta Pages retrieval failed:", pagesData.error);
      return fail("Unable to retrieve your Facebook Pages.");
    }

    const pages = pagesData.data as MetaPage[];

    if (pages.length === 0) {
      return fail(
        "No Facebook Pages were found. Check your Page access and permissions."
      );
    }

    // 4. Create a server-only Supabase client.
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // 5. Prepare encrypted Facebook and Instagram account records.
    const expiresIn = Number(tokenData.expires_in);
    const tokenExpiresAt = Number.isFinite(expiresIn) && expiresIn > 0
      ? new Date(Date.now() + expiresIn * 1000).toISOString()
      : null;

    const accountRows = [];

    for (const page of pages) {
      if (!page.id || !page.name || !page.access_token) {
        continue;
      }

      const encryptedPageToken = encryptToken(page.access_token);

      accountRows.push({
        user_id: user.id,
        platform: "facebook",
        account_id: page.id,
        account_name: page.name,
        encrypted_access_token: encryptedPageToken,
        token_expires_at: tokenExpiresAt,
        metadata: {
          page_id: page.id,
          page_name: page.name,
        },
      });

      const instagram = page.instagram_business_account;

      if (instagram?.id) {
        accountRows.push({
          user_id: user.id,
          platform: "instagram",
          account_id: instagram.id,
          account_name: instagram.username || page.name,
          encrypted_access_token: encryptedPageToken,
          token_expires_at: tokenExpiresAt,
          metadata: {
            page_id: page.id,
            page_name: page.name,
            instagram_account_id: instagram.id,
            instagram_username: instagram.username || null,
          },
        });
      }
    }

    if (accountRows.length === 0) {
      return fail("No usable Facebook or Instagram accounts were found.");
    }

    // 6. Save records using the server-only service-role client.
   const { error: insertError } = await admin
  .from("social_accounts")
  .upsert(accountRows, {
    onConflict: "user_id,platform,account_id",
  });

    if (insertError) {
      console.error("Saving Meta accounts failed:", insertError);
      return fail("Unable to save your connected Meta accounts.");
    }

    // 7. Return to SocialSync.
    const response = NextResponse.redirect(
      new URL("/?meta=connected", request.url)
    );

    response.cookies.delete("meta_oauth_state");
    response.cookies.delete("meta_access_token");

    return response;
  } catch (error) {
    console.error("Meta callback failed:", error);
    return fail("Unexpected Meta callback error.");
  }
}
