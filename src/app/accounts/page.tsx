
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type SocialAccount = {
  id: string;
  platform: string;
  account_id: string;
  account_name: string;
};

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadAccounts() {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !user) {
        setMessage("Please log in to view your connected accounts.");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("social_accounts")
        .select("id, platform, account_id, account_name")
        .eq("user_id", user.id);
        console.log("LOGGED IN USER ID:", user.id);
console.log("ACCOUNTS DATA:", data);
console.log("ACCOUNTS ERROR:", error);

      if (error) {
        setMessage("Unable to load accounts: " + error.message);
      } else {
        setAccounts(data || []);
      }

      setLoading(false);
    }

    loadAccounts();
  }, []);

  const platforms = [
    { name: "Facebook", key: "facebook", description: "Pages and posts", icon: "f" },
    { name: "Instagram", key: "instagram", description: "Photos and reels", icon: "◎" },
    { name: "X", key: "x", description: "Tweets and updates", icon: "𝕏" },
    { name: "Threads", key: "threads", description: "Threads and conversations", icon: "@" },
    { name: "YouTube", key: "youtube", description: "Videos and shorts", icon: "▶" },
    { name: "LinkedIn", key: "linkedin", description: "Professional updates", icon: "in" },
  ];

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">
        <p className="text-sm text-slate-500">Workspace / Accounts</p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Accounts
        </h1>

        <p className="mt-2 text-slate-600">
          Manage your social media from one place.
        </p>

        <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Your Social Accounts
          </h2>

          <p className="mt-1 text-slate-500">
            Accounts connected to your SocialSync workspace.
          </p>

          {loading ? (
            <p className="mt-8 text-slate-600">Loading accounts...</p>
          ) : message ? (
            <p className="mt-8 text-red-600">{message}</p>
          ) : (
            <div className="mt-7 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {platforms.map((platform) => {
                const connected = accounts.filter(
                  (account) => account.platform === platform.key
                );

                return (
                  <div
                    key={platform.key}
                    className="rounded-xl border border-slate-200 p-5"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-3xl font-bold text-blue-600">
                          {platform.icon}
                        </div>
                        <h3 className="mt-3 font-bold text-slate-900">
                          {platform.name}
                        </h3>
                        <p className="text-sm text-slate-500">
                          {platform.description}
                        </p>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          connected.length
                            ? "bg-green-100 text-green-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {connected.length ? "Connected" : "Not connected"}
                      </span>
                    </div>

                    {connected.length > 0 && (
                      <div className="mt-5 border-t border-slate-100 pt-4">
                        {connected.map((account) => (
                          <div key={account.id} className="mb-3">
                            <p className="font-semibold text-slate-800">
                              {account.account_name}
                            </p>
                            <p className="text-xs text-slate-500">
                              Account ID: {account.account_id}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <p className="mt-7 rounded-lg bg-blue-50 p-4 text-sm text-blue-700">
            Connected accounts are loaded from your Supabase database.
            Actual publishing features will be tested separately.
          </p>
        </section>
      </div>
    </main>
  );
}
