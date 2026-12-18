
"use client";

/* eslint-disable @next/next/no-img-element */

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  FaFacebookF,
  FaInstagram,
  FaYoutube,
  FaLinkedinIn,
} from "react-icons/fa";

import { FaXTwitter } from "react-icons/fa6";
import { supabase } from "./lib/supabase";
import { SiThreads } from "react-icons/si";

type PostStatus = "Draft" | "Scheduled";

interface SavedPost {
  id: number;
  caption: string;
  platforms: string[];
  platformCaptions: Record<string, string>;
  mediaName: string;
  mediaPath?: string | null;
  mediaUrl?: string;
  createdAt: string;
  scheduledDate: string;
  scheduledTime: string;
  status: PostStatus;
}

interface PostRow {
  local_id: string | number;
  caption?: string | null;
  platforms?: string[] | null;
  platform_captions?: Record<string, string> | null;
  media_name?: string | null;
  media_url?: string | null;
  created_at?: string | null;
  scheduled_at?: string | null;
  status?: string | null;
}


const platforms = [
  { name: "Facebook", icon: <FaFacebookF />, color: "bg-blue-600", type: "Meta" },
  { name: "Instagram", icon: <FaInstagram />, color: "bg-pink-600", type: "Meta" },
  { name: "X (Twitter)", icon: <FaXTwitter />, color: "bg-black", type: "Social" },
  { name: "Threads", icon: <SiThreads />, color: "bg-gray-800", type: "Social" },
  { name: "YouTube", icon: <FaYoutube />, color: "bg-red-600", type: "Video" },
  { name: "LinkedIn", icon: <FaLinkedinIn />, color: "bg-sky-700", type: "Professional" },
];


const navigation = [
  { name: "Overview", icon: "▦" },
  { name: "Create Post", icon: "✎" },
  { name: "Content Calendar", icon: "▦" },
  { name: "All Posts", icon: "▤" },
  { name: "Accounts", icon: "◎" },
  { name: "Analytics", icon: "▥" },
  { name: "Publishing Queue", icon: "◷" },
];

export default function Home() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  useEffect(() => {
  async function testSupabase() {
    const { error } = await supabase
      .from("posts")
      .select("*")
      .limit(1);

    if (error) {
      console.log("Supabase connection test:", error.message);
    } else {
      console.log("Supabase connected successfully!");
    }
  }

  testSupabase();
}, []);
  const [activePage, setActivePage] = useState("Overview");
  const [showComposer, setShowComposer] = useState(false);
  const [caption, setCaption] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
const [scheduledTime, setScheduledTime] = useState("10:00");
  const [notice, setNotice] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
const [selectedFile, setSelectedFile] = useState<File | null>(null);
const [mediaPreview, setMediaPreview] = useState("");
const [existingMediaName, setExistingMediaName] = useState("");
const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
type SocialAccount = {
  id: string;
  platform: string;
  account_id: string;
  account_name: string;
};

const [connectedAccounts, setConnectedAccounts] = useState<SocialAccount[]>([]);
useEffect(() => {
  async function loadConnectedAccounts() {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      console.log("No logged-in user found.");
      return;
    }

    const { data, error } = await supabase
      .from("social_accounts")
      .select("id, platform, account_id, account_name")
      .eq("user_id", user.id);

    if (error) {
      console.error("Failed to load connected accounts:", error.message);
      return;
    }

    setConnectedAccounts(data || []);
    console.log("Homepage connected accounts:", data);
  }

  loadConnectedAccounts();
}, []);
const [platformCaptions, setPlatformCaptions] = useState<Record<string, string>>({});
const [savedPosts, setSavedPosts] = useState<SavedPost[]>([]);
const [searchTerm, setSearchTerm] = useState("");
const [postFilter, setPostFilter] = useState("All");
const filteredPosts = savedPosts.filter((post) => {
  const matchesSearch = (post.caption || "")
    .toLowerCase()
    .includes(searchTerm.toLowerCase());

  const matchesFilter =
    postFilter === "All" || post.status === postFilter;

  return matchesSearch && matchesFilter;
});
const [calendarMonth, setCalendarMonth] = useState(() => new Date(2026, 11, 12));
const [selectedCalendarDate, setSelectedCalendarDate] = useState(() => new Date(2026, 11, 12));
const [editingPostId, setEditingPostId] = useState<number | null>(null);
useEffect(() => {
  const frame = window.requestAnimationFrame(() => {
    const today = new Date();
    setCalendarMonth(today);
    setSelectedCalendarDate(today);
  });

  return () => window.cancelAnimationFrame(frame);
}, []);

useEffect(() => {
  if (!currentUserId) return;

  
async function loadPosts() {
  const { data, error } = await supabase
    .from("posts")
    .select("*")
    .eq("user_id", currentUserId)
    .order("created_at", { ascending: false });

  if (error) {
    setNotice("Could not load posts: " + error.message);
    return;
  }

  const formattedPosts = await Promise.all(
    (data || []).map(async (post: PostRow) => {
      const scheduled = post.scheduled_at
        ? new Date(post.scheduled_at)
        : null;

      let mediaUrl = "";

      // Generate a temporary secure URL for private media.
      if (post.media_url) {
        const { data: signedData, error: signedError } =
          await supabase.storage
            .from("socialsync-media")
            .createSignedUrl(post.media_url, 60 * 60);

        if (signedError) {
          console.error("Could not create media URL:", signedError.message);
        } else {
          mediaUrl = signedData.signedUrl;
        }
      }

      return {
        id: Number(post.local_id),
        caption: post.caption || "",
        platforms: post.platforms || [],
        platformCaptions: post.platform_captions || {},
        mediaName: post.media_name || "",
        mediaPath: post.media_url || "",
        mediaUrl,
        createdAt: post.created_at || "",
        scheduledDate: scheduled
          ? `${scheduled.getFullYear()}-${String(scheduled.getMonth() + 1).padStart(2, "0")}-${String(scheduled.getDate()).padStart(2, "0")}`
          : "",
        scheduledTime: scheduled
          ? `${String(scheduled.getHours()).padStart(2, "0")}:${String(scheduled.getMinutes()).padStart(2, "0")}`
          : "10:00",
        status:
          post.status === "scheduled" ? "Scheduled" as const : "Draft" as const,
      };
    })
  );

  setSavedPosts(formattedPosts);

  localStorage.setItem(
    "socialsync_posts",
    JSON.stringify(formattedPosts)
  );
}


  loadPosts();
}, [currentUserId]);
useEffect(() => {
  async function checkAuth() {
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      router.replace("/login");
      return;
    }
setCurrentUserId(session.user.id);
    setAuthChecked(true);
  }

  checkAuth();
}, [router]);
function getCalendarDays() {
  const year = calendarMonth.getFullYear();
  const month = calendarMonth.getMonth();

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  return [
    ...Array(firstDay).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
}

function changeCalendarMonth(direction: number) {
  setCalendarMonth(
    new Date(
      calendarMonth.getFullYear(),
      calendarMonth.getMonth() + direction,
      1
    )
  );
}

async function savePost(isDraft = false) {
  if (!isDraft && scheduledDate) {
    const selectedDateTime = new Date(
      `${scheduledDate}T${scheduledTime}`
    );

    if (selectedDateTime <= new Date()) {
      setNotice("Please select a future date and time.");
      return;
    }
  }

  if (!currentUserId) {
    setNotice("Please log in again.");
    return;
  }

  const postId = editingPostId ?? Date.now();

  let mediaPath: string | null = null;
  let mediaName = selectedFile?.name || "";

  // Preserve existing media when editing without selecting a new file.
  if (!selectedFile && editingPostId !== null) {
    const { data: existingPost, error: fetchError } = await supabase
      .from("posts")
      .select("media_url, media_name")
      .eq("user_id", currentUserId)
      .eq("local_id", String(postId))
      .maybeSingle();

    if (fetchError) {
      setNotice("Could not load existing media: " + fetchError.message);
      return;
    }

    mediaPath = existingPost?.media_url || null;
    mediaName = existingPost?.media_name || "";
  }

  // Upload newly selected media.
  if (selectedFile) {
    const safeFileName = selectedFile.name.replace(
      /[^a-zA-Z0-9._-]/g,
      "_"
    );

    const filePath = `${currentUserId}/${postId}-${Date.now()}-${safeFileName}`;

    const { data: uploadData, error: uploadError } =
      await supabase.storage
        .from("socialsync-media")
        .upload(filePath, selectedFile);

    if (uploadError) {
      setNotice("Media upload failed: " + uploadError.message);
      return;
    }

    mediaPath = uploadData.path;
  }

  const newPost: SavedPost = {
    id: postId,
    caption,
    platforms: selectedPlatforms,
    platformCaptions,
    mediaName,
    mediaPath,
    createdAt: new Date().toLocaleString(),
    scheduledDate,
    scheduledTime,
    status: !isDraft && scheduledDate ? "Scheduled" : "Draft",
  };

  const { error } = await supabase.from("posts").upsert(
    {
      user_id: currentUserId,
      local_id: String(newPost.id),
      caption: newPost.caption,
      platforms: newPost.platforms,
      platform_captions: newPost.platformCaptions,
      media_name: newPost.mediaName,
      media_url: mediaPath,
      status: newPost.status.toLowerCase(),
      scheduled_at:
        newPost.status === "Scheduled"
          ? new Date(
              `${newPost.scheduledDate}T${newPost.scheduledTime}`
            ).toISOString()
          : null,
    },
    { onConflict: "user_id,local_id" }
  );

  if (error) {
    setNotice("Database save failed: " + error.message);
    return;
  }

  let updatedPosts;

  if (editingPostId !== null) {
    updatedPosts = savedPosts.map((post) =>
      post.id === editingPostId ? newPost : post
    );
  } else {
    updatedPosts = [newPost, ...savedPosts];
  }

  localStorage.setItem(
    "socialsync_posts",
    JSON.stringify(updatedPosts)
  );

  setSavedPosts(updatedPosts);

  setNotice(
    editingPostId !== null
      ? "Post updated successfully!"
      : "Post saved successfully!"
  );

  setEditingPostId(null);
  setScheduledDate("");
  setScheduledTime("10:00");
  setSelectedFile(null);
  setMediaPreview("");
  if (fileInputRef.current) {
    fileInputRef.current.value = "";
  }
  setShowPreview(false);
}

function editPost(post: SavedPost) {
  setEditingPostId(post.id);
  setCaption(post.caption || "");
  setSelectedPlatforms(post.platforms || []);
  setPlatformCaptions(post.platformCaptions || {});
  setSelectedFile(null);
setMediaPreview(post.mediaUrl || "");
setExistingMediaName(post.mediaName || "");
setScheduledDate(post.scheduledDate || "");
setScheduledTime(post.scheduledTime || "10:00");
  setShowPreview(false);
  setNotice("");
  setActivePage("Create Post");
  setShowComposer(true);
}


async function deletePost(postId: number) {
  if (!currentUserId) {
    setNotice("Please log in again.");
    return;
  }

  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("user_id", currentUserId)
    .eq("local_id", String(postId));

  if (error) {
    setNotice("Delete failed: " + error.message);
    return;
  }

  const updatedPosts = savedPosts.filter(
    (post) => post.id !== postId
  );

  localStorage.setItem(
    "socialsync_posts",
    JSON.stringify(updatedPosts)
  );

  setSavedPosts(updatedPosts);
  setNotice("Post deleted successfully!");
}

 function openComposer() { 
setActivePage("Create Post");
  setShowComposer(true);
  setNotice("");
}
function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
  const file = event.target.files?.[0];

  if (!file) return;

  if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
    setNotice("Please select an image or video.");
    return;
  }

  setSelectedFile(file);
  setMediaPreview(URL.createObjectURL(file));
  setNotice("");
}
if (!authChecked) {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <p className="text-lg font-semibold text-slate-600">
        Checking login...
      </p>
    </div>
  );
}
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div className="flex min-h-screen">

        {/* SIDEBAR */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-6 md:flex md:flex-col">
          <div className="mb-10 flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-xl font-bold text-white">
              S
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">SocialSync</h1>
              <p className="text-xs text-slate-500">One Post. Every Platform.</p>
            </div>
          </div>

          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => (
              <button
                key={item.name}
                onClick={() => {
                  setActivePage(item.name);
                  setShowComposer(item.name === "Create Post");
                  setNotice("");
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                  activePage === item.name
                    ? "bg-blue-50 text-blue-700"
                    : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.name}
              </button>
            ))}
          </nav>
          <button
  onClick={async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setNotice(error.message);
      return;
    }

    router.replace("/login");
  }}
  className="mt-6 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-medium text-red-600 transition hover:bg-red-50"
>
  <span className="text-lg">↪</span>
  Logout
</button>
        </aside>
        {/* MAIN CONTENT */}
        <main className="min-w-0 flex-1 p-5 md:p-9">
          <header className="mb-9 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm text-slate-500">Workspace / {activePage}</p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
                {activePage === "Overview"
                  ? "Welcome to SocialSync 👋"
                  : activePage}
              </h2>
              <p className="mt-2 text-sm text-slate-500">
                Manage your social media from one place.
              </p>
            </div>

            <button
              onClick={openComposer}
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              + Create New Post
            </button>
          </header>

          {/* STATISTICS */}
{activePage === "Overview" && (
          <section className="mb-9 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { title: "Connected Accounts", value: "0", icon: "◎" },
              { title: "Published Posts", value: "0", icon: "✓" },
              { title: "Scheduled Posts", value: "0", icon: "◷" },
              { title: "Failed Posts", value: "0", icon: "!" },
            ].map((stat) => (
              <div
                key={stat.title}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-slate-500">
                    {stat.title}
                  </p>
                  <span className="text-xl text-blue-600">{stat.icon}</span>
                </div>
                <p className="mt-4 text-3xl font-bold">{stat.value}</p>
                <p className="mt-1 text-xs text-slate-400">
                  No publishing data yet
                </p>
              </div>
            ))}
          </section>

)}
{activePage === "Overview" && (
  <>
{/* SOCIAL ACCOUNTS */}
          <section className="mb-9">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold">Social Media Accounts</h3>
                <p className="mt-1 text-sm text-slate-500">
                  Connect your platforms to start publishing.
                </p>
              </div>
              <button
                onClick={() => {
                  setActivePage("Accounts");
                  setShowComposer(false);
                  setNotice("Official account connections will be configured in a later development phase.");
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold hover:bg-slate-50"
              >
                Manage Accounts
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {platforms.map((platform) => (
                <div
                  key={platform.name}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className={`flex h-11 w-11 items-center justify-center rounded-xl text-lg font-bold text-white ${platform.color}`}>
                      {platform.icon}
                    </div>
                    <div>
                      <h4 className="font-semibold">{platform.name}</h4>
                      <p className="text-xs text-slate-400">{platform.type}</p>
                    </div>
                  </div>

<div className="mt-5 flex items-center justify-between">
  {connectedAccounts.some(
    (account) =>
      account.platform.toLowerCase() === platform.name.toLowerCase()
  ) ? (
    <span className="rounded-full bg-green-100 px-3 py-1 text-xs font-medium text-green-700">
      Connected
    </span>
  ) : (
    <>
      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-500">
        Not connected
      </span>

      <button
        onClick={() => {
          setActivePage("Accounts");
          setShowComposer(false);
          setNotice(`${platform.name}: official API connection is not configured yet.`);
        }}
        className="text-sm font-semibold text-blue-600 hover:text-blue-800"
      >
        Connect →
      </button>
    </>
  )}
</div>

                </div>
              ))}
            </div>
          </section>

          {/* BOTTOM SECTION */}
          <section className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-lg font-bold">Recent Publishing Activity</h3>
<div className="py-4">
  {savedPosts.length === 0 ? (
    <div className="py-10 text-center">
      <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50">
        ◷
      </div>
      <p className="font-semibold">No activity yet</p>
      <p className="mt-2 text-sm text-slate-500">
        Your saved drafts will appear here.
      </p>
    </div>
  ) : (
    <div className="space-y-3">
{savedPosts.map((post) => (
        <div
          key={post.id}
          className="rounded-xl border border-slate-200 p-4"
        >
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="rounded-full px-3 py-1 text-xs font-semibold bg-blue-50 text-blue-700">
              {post.status}
            </span>
            <span className="text-xs text-slate-500">
              {post.createdAt}
            </span>
          </div>

          <p className="text-sm text-slate-800">
            {post.caption}
          </p>

          <p className="mt-2 text-xs text-slate-500">
            Platforms: {post.platforms?.join(", ") || "None selected"}
          </p>

          {post.mediaName && (
            <p className="mt-1 text-xs text-slate-500">
              Media: {post.mediaName}
            </p>
          )}
          
<button
  onClick={() => editPost(post)}
  className="mt-3 mr-2 rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-100"
>
  Edit Draft
</button>

          <button
  onClick={() => {
    if (window.confirm("Are you sure you want to delete this draft?")) {
      deletePost(post.id);
    }
  }}
  className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
>
  Delete Draft
</button>
        </div>
      ))}
    </div>
  )}
</div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h3 className="text-lg font-bold">Quick Start</h3>
              <p className="mt-2 text-sm text-slate-500">
                Start managing your content with SocialSync.
              </p>
              <button
                onClick={openComposer}
                className="mt-6 w-full rounded-xl bg-blue-600 px-4 py-3 font-semibold text-white hover:bg-blue-700"
              >
                + Create Your First Post
              </button>
              <div className="mt-4 rounded-xl bg-blue-50 p-4">
                <p className="text-sm font-semibold text-blue-800">
                  One Post. Every Platform.
                </p>
                <p className="mt-1 text-xs text-blue-600">
                  Your centralized publishing workspace starts here.
                </p>
              </div>
            </div>
          </section>
            </>
)}

          
{activePage === "All Posts" && (
  <section className="rounded-2xl border border-slate-200 bg-white p-6">
    <div className="mb-5 flex items-center justify-between">
      <div>
        <h2 className="text-xl font-bold">Your Posts</h2>
        <p className="mt-1 text-sm text-slate-500">
          Manage all your saved social media drafts.
        </p>
      </div>
      <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
        {savedPosts.length} Posts
      </span>
    </div>
<div className="my-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
  <input
    type="text"
    placeholder="Search posts by caption..."
    value={searchTerm}
    onChange={(e) => setSearchTerm(e.target.value)}
    className="w-full rounded-lg border border-slate-300 px-4 py-3"
  />

  <select
    value={postFilter}
    onChange={(e) => setPostFilter(e.target.value)}
    className="w-full rounded-lg border border-slate-300 px-4 py-3"
  >
    <option value="All">All Posts</option>
    <option value="Draft">Drafts</option>
    <option value="Scheduled">Scheduled</option>
  </select>
</div>
    {savedPosts.length === 0 ? (
      <div className="py-12 text-center">
        <p className="font-semibold">No posts created yet</p>
        <p className="mt-2 text-sm text-slate-500">
          Create your first post to see it here.
        </p>
        <button
          onClick={openComposer}
          className="mt-4 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white"
        >
          + Create New Post
        </button>
      </div>
    ) : (
      <div className="space-y-4">
{filteredPosts.map((post) => (
          <div
            key={post.id}
            className="rounded-xl border border-slate-200 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {post.status}
              </span>
              <span className="text-xs text-slate-500">
                {post.createdAt}
              </span>
            </div>

            <p className="mt-3 text-sm text-slate-800">
              {post.caption}
            </p>

{post.mediaUrl && (
  <div className="mt-4">
    {/\.(mp4|webm|ogg|mov|m4v)$/i.test(post.mediaName || "") ? (
      <video
        src={post.mediaUrl}
        controls
        className="max-h-80 w-full rounded-xl object-contain"
      />
    ) : (
      <img
        src={post.mediaUrl}
        alt="Post media"
        className="max-h-80 w-full rounded-xl object-contain"
      />
    )}
  </div>
)}


            <p className="mt-2 text-xs text-slate-500">
              Platforms: {post.platforms?.join(", ") || "None selected"}
            </p>

            {post.mediaName && (
              <p className="mt-1 text-xs text-slate-500">
                Media: {post.mediaName}
              </p>
            )}

            <div className="mt-4 flex gap-2">
              <button
                onClick={() => editPost(post)}
                className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700"
              >
                Edit
              </button>

              <button
                onClick={() => {
                  if (window.confirm("Are you sure you want to delete this post?")) {
                    deletePost(post.id);
                  }
                }}
                className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
)}
{activePage === "Content Calendar" && (
  <section className="rounded-2xl border border-slate-200 bg-white p-6">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="text-xl font-bold">Content Calendar</h2>
        <p className="mt-1 text-sm text-slate-500">
          Plan and organize your social media content.
        </p>
      </div>

      <button
        onClick={openComposer}
        className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
      >
        + Create Post
      </button>
    </div>

    <div className="mb-5 flex items-center justify-between">
      <button
        onClick={() => changeCalendarMonth(-1)}
        className="rounded-lg border px-4 py-2"
      >
        ← Previous
      </button>

      <h3 className="text-lg font-bold">
        {calendarMonth.toLocaleDateString("en-US", {
          month: "long",
          year: "numeric",
        })}
      </h3>

      <button
        onClick={() => changeCalendarMonth(1)}
        className="rounded-lg border px-4 py-2"
      >
        Next →
      </button>
    </div>

    <div className="grid grid-cols-7 gap-2 text-center">
      {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
        <div key={day} className="py-2 text-sm font-semibold text-slate-500">
          {day}
        </div>
      ))}

      {getCalendarDays().map((day, index) => (
        <button
          key={index}
          disabled={!day}
          onClick={() =>
            day &&
            setSelectedCalendarDate(
              new Date(
                calendarMonth.getFullYear(),
                calendarMonth.getMonth(),
                day
              )
            )
          }
          className={`min-h-16 rounded-xl border p-2 text-sm ${
            day &&
            selectedCalendarDate.getDate() === day &&
            selectedCalendarDate.getMonth() === calendarMonth.getMonth() &&
            selectedCalendarDate.getFullYear() === calendarMonth.getFullYear()
              ? "border-blue-600 bg-blue-50 font-bold text-blue-700"
              : "border-slate-100 hover:bg-slate-50"
          }`}
        >
          {day || ""}
        </button>
      ))}
    </div>

    <div className="mt-6 rounded-xl bg-slate-50 p-4">
      <h3 className="font-bold">
        Selected Date: {selectedCalendarDate.toLocaleDateString()}
      </h3>
<div className="mt-3 space-y-3">
  {savedPosts.filter((post) => {
    const date = selectedCalendarDate;
    const selectedDate =
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

    return post.status === "Scheduled" && post.scheduledDate === selectedDate;
  }).length === 0 ? (
    <p className="text-sm text-slate-500">
      No scheduled posts for this date.
    </p>
  ) : (
    savedPosts
      .filter((post) => {
        const date = selectedCalendarDate;
        const selectedDate =
          `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

        return post.status === "Scheduled" && post.scheduledDate === selectedDate;
      })
      .map((post) => (
        <div key={post.id} className="rounded-xl border border-blue-200 bg-blue-50 p-4">
          <p className="font-semibold">{post.caption}</p>
          <p className="mt-2 text-sm text-slate-600">
            Time: {post.scheduledTime}
          </p>
          <p className="text-sm text-slate-600">
            Platforms: {post.platforms.join(", ")}
          </p>
        </div>
      ))
  )}
</div>
    </div>
  </section>
)}

      {activePage === "Publishing Queue" && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold">Scheduled Posts</h2>
              <p className="mt-1 text-sm text-slate-500">
                View and manage your upcoming posts.
              </p>
            </div>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
              {savedPosts.filter((post) => post.status === "Scheduled").length} Scheduled
            </span>
          </div>

          {savedPosts.filter((post) => post.status === "Scheduled").length === 0 ? (
            <div className="py-12 text-center">
              <h3 className="font-semibold">No scheduled posts yet</h3>
              <p className="mt-2 text-sm text-slate-500">
                Schedule a post to see it here.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {savedPosts
                .filter((post) => post.status === "Scheduled")
                .map((post) => (
                  <div
                    key={post.id}
                    className="rounded-xl border border-slate-200 p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                        Scheduled
                      </span>
                      <span className="text-sm text-slate-500">
                        {post.scheduledDate} at {post.scheduledTime}
                      </span>
                    </div>

                    <p className="whitespace-pre-wrap text-sm text-slate-800">
                      {post.caption}
                    </p>

                    <p className="mt-3 text-xs text-slate-500">
                      Platforms: {(post.platforms || []).join(", ")}
                    </p>

                    {post.mediaName && (
                      <p className="mt-1 text-xs text-slate-500">
                        Media: {post.mediaName}
                      </p>
                    )}
                  

<button
  onClick={async () => {
    const { error } = await supabase
      .from("posts")
      .update({
        status: "draft",
        scheduled_at: null,
      })
      .eq("user_id", currentUserId)
      .eq("local_id", String(post.id));

    if (error) {
      setNotice("Could not cancel schedule: " + error.message);
      return;
    }

    const updatedPosts: SavedPost[] = savedPosts.map((item) =>
      item.id === post.id
        ? {
            ...item,
            status: "Draft",
            scheduledDate: "",
            scheduledTime: "",
          }
        : item
    );

    localStorage.setItem(
      "socialsync_posts",
      JSON.stringify(updatedPosts)
    );

    setSavedPosts(updatedPosts);
    setNotice("Schedule cancelled successfully!");
  }}
  className="mt-3 rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
>
  Cancel Schedule
</button>

<button
  onClick={() => editPost(post)}
  className="mt-3 rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-100"
>
  Edit Schedule
</button>

                  </div>
                ))}
            </div>
          )}
        </section>
      )}

{/* ACCOUNTS PAGE */}
{activePage === "Accounts" && (
  <section className="rounded-2xl border border-slate-200 bg-white p-6">
    <div className="mb-6">
      <h2 className="text-xl font-bold">Connect Your Social Accounts</h2>
      <p className="mt-1 text-sm text-slate-500">
        Manage your social media platforms from one place.
      </p>
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {[

        { name: "Facebook", logo: "https://cdn.simpleicons.org/facebook/0866FF", description: "Pages and posts" },
        { name: "Instagram", logo: "https://cdn.simpleicons.org/instagram/E4405F", description: "Photos and reels" },
        { name: "X", logo: "https://cdn.simpleicons.org/x/000000", description: "Tweets and updates" },
        { name: "Threads", logo: "https://cdn.simpleicons.org/threads/000000", description: "Threads and conversations" },
        { name: "YouTube", logo: "https://cdn.simpleicons.org/youtube/FF0000", description: "Videos and shorts" },
        { name: "LinkedIn", logo: "https://upload.wikimedia.org/wikipedia/commons/c/ca/LinkedIn_logo_initials.png", description: "Professional updates" },

      ].map((platform) => (
        <div
          key={platform.name}
          className="rounded-xl border border-slate-200 p-5"
        >
<div className="mb-3 text-3xl">
  <Image src={platform.logo} alt={platform.name} width={40} height={40} unoptimized className="h-10 w-10" />
</div>

          <h3 className="font-bold">{platform.name}</h3>

          <p className="mt-1 text-sm text-slate-500">
            {platform.description}
          </p>

          <div className="mt-4 flex items-center justify-between gap-2">
            {(() => {
  const platformAccounts = connectedAccounts.filter(
    (account) =>
      account.platform.toLowerCase() === platform.name.toLowerCase()
  );

  return (
    <div className="flex flex-col gap-2">
      <span
        className={`text-xs font-semibold ${
          platformAccounts.length
            ? "text-green-600"
            : "text-slate-500"
        }`}
      >
        {platformAccounts.length ? "Connected" : "Not connected"}
      </span>

      {platformAccounts.map((account) => (
        <span key={account.id} className="text-sm font-medium text-slate-700">
          {account.account_name}
        </span>
      ))}
    </div>
  );
})()}

{!connectedAccounts.some(
  (account) =>
    account.platform.toLowerCase() === platform.name.toLowerCase()
) && (
  <button
    onClick={() => {
      if (
        platform.name === "Facebook" ||
        platform.name === "Instagram"
      ) {
        window.location.href = "/api/meta";
        return;
      }

      alert(
        `${platform.name} OAuth connection will be integrated in a later development stage.`
      );
    }}
    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
  >
    Connect
  </button>
)}
          </div>
        </div>
      ))}
    </div>

    <p className="mt-6 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
      Note: Connected accounts are loaded from your SocialSync database.
    </p>
  </section>
)}



{/* ANALYTICS PAGE */}
{activePage === "Analytics" && (
  <section className="rounded-2xl border border-slate-200 bg-white p-6">
    <h2 className="text-xl font-bold">Social Media Analytics</h2>
    <p className="mt-1 text-sm text-slate-500">
      Track your SocialSync content performance.
    </p>

    <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[
        { label: "Total Posts", value: savedPosts.length },
        {
          label: "Draft Posts",
          value: savedPosts.filter((p) => p.status === "Draft").length
        },
        {
          label: "Scheduled Posts",
          value: savedPosts.filter((p) => p.status === "Scheduled").length
        },
        {
          label: "Platforms Used",
          value: new Set(savedPosts.flatMap((p) => p.platforms || [])).size
        }
      ].map((item) => (
        <div key={item.label} className="rounded-xl border border-slate-200 bg-slate-50 p-5">
          <p className="text-sm text-slate-500">{item.label}</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">{item.value}</p>
        </div>
      ))}
    </div>

    <div className="mt-6 rounded-xl border border-slate-200 p-5">
      <h3 className="font-bold">Platform Activity</h3>

      {["Facebook", "Instagram", "X", "Threads", "YouTube", "LinkedIn"].map((platform) => {
        const count = savedPosts.filter((post) =>
          (post.platforms || []).includes(platform)
        ).length;

        const maximum = Math.max(
          1,
          ...["Facebook", "Instagram", "X", "Threads", "YouTube", "LinkedIn"].map(
            (name) =>
              savedPosts.filter((post) =>
                (post.platforms || []).includes(name)
              ).length
          )
        );

        return (
          <div key={platform} className="mt-5">
            <div className="flex justify-between text-sm">
              <span>{platform}</span>
              <strong>{count} posts</strong>
            </div>
            <div className="mt-2 h-2 rounded-full bg-slate-100">
              <div
                className="h-2 rounded-full bg-blue-600"
                style={{ width: `${(count / maximum) * 100}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>

    <p className="mt-5 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
      Note: These are local post statistics. Live reach, impressions and
      engagement require connected social media accounts and official APIs.
    </p>
  </section>
)}

{/* POST PREVIEW */}
{showPreview && (
  <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4">
    <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Post Preview</h2>
        <button
          onClick={() => setShowPreview(false)}
          className="text-2xl text-slate-400 hover:text-slate-800"
        >
          ×
        </button>
      </div>

      <p className="mt-2 text-sm text-slate-500">
        Review your content before publishing.
      </p>

      <div className="mt-5 rounded-xl border border-slate-200 p-4">
        <h3 className="font-semibold">Selected Platforms</h3>
        <p className="mt-2 text-sm text-slate-600">
          {selectedPlatforms.length > 0
            ? selectedPlatforms.join(", ")
            : "No platforms selected"}
        </p>

        <h3 className="mt-4 font-semibold">Post Content</h3>
        <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
          {caption || "No caption entered"}
        </p>
{scheduledDate && (
  <div className="mt-4 rounded-lg bg-blue-50 p-3">
    <h3 className="font-semibold text-blue-800">
      Scheduled Publishing
    </h3>
    <p className="mt-1 text-sm text-slate-700">
      Date: {scheduledDate}
    </p>
    <p className="text-sm text-slate-700">
      Time: {scheduledTime}
    </p>
  </div>
)}
        {selectedPlatforms.map((platform) => (
          <div key={platform} className="mt-4 border-t pt-3">
            <h4 className="font-semibold">{platform} Caption</h4>
            <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">
              {platformCaptions[platform] || caption}
            </p>
          </div>
        ))}

{mediaPreview && (
  <div className="mt-4">
    <h3 className="mb-2 font-semibold">Attached Media</h3>

    {(selectedFile?.type.startsWith("video/") ||
      /\.(mp4|webm|ogg|mov|m4v)$/i.test(
        selectedFile?.name || existingMediaName
      )) ? (
      <video
        src={mediaPreview}
        controls
        className="max-h-64 w-full rounded-lg"
      />
    ) : (
      <img
        src={mediaPreview}
        alt="Post preview"
        className="max-h-64 w-full rounded-lg object-contain"
      />
    )}
  </div>
)}
      </div>

      <button
        onClick={() => setShowPreview(false)}
        className="mt-5 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-700"
      >
        Back to Edit
      </button>
      <button
 onClick={() => savePost(true)}
  className="mt-3 w-full rounded-xl border border-blue-200 bg-blue-50 px-5 py-3 font-semibold text-blue-700 hover:bg-blue-100"
>
  Save Draft
</button>
{scheduledDate && (
  <button
    onClick={() => savePost(false)}
    className="mt-3 w-full rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white"
  >
    Schedule Post
  </button>
)}
    </div>
  </div>
)}

          {/* POST COMPOSER */}
          {showComposer && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
              <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold">Create a Post</h3>
                  <button
                    onClick={() => setShowComposer(false)}
                    className="text-2xl text-slate-400 hover:text-slate-800"
                  >
                    ×
                  </button>

                </div>
                <p className="mt-2 text-sm text-slate-500">
                  Start writing your social media content.
                </p>
<input
  ref={fileInputRef}
  type="file"
  accept="image/*,video/*"
  className="hidden"
  onChange={handleFileChange}
/>
<textarea
  value={caption}
  onChange={(event) => setCaption(event.target.value)}
  placeholder="What would you like to share?"
  className="mt-5 min-h-36 w-full rounded-xl border border-slate-200 p-4 text-sm outline-none focus:ring-2 focus:ring-blue-500"
/>
<div className="mt-3">
  <button
    type="button"
    onClick={() => fileInputRef.current?.click()}
    className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
  >
    + Upload Image / Video
  </button>
</div>
<div className="mt-5 rounded-xl border border-slate-200 p-4">
  <h3 className="mb-3 text-sm font-bold text-slate-800">
    Select Social Media Platforms
  </h3>

  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
    {["Facebook", "Instagram", "X", "Threads", "YouTube", "LinkedIn"].map((platform) => (
      <label
        key={platform}
        className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 p-3 text-sm hover:bg-blue-50"
      >
        <input
          type="checkbox"
          checked={selectedPlatforms.includes(platform)}
          onChange={(event) => {
            if (event.target.checked) {
              setSelectedPlatforms([...selectedPlatforms, platform]);
            } else {
              setSelectedPlatforms(
                selectedPlatforms.filter((item) => item !== platform)
              );
            }
          }}
          className="h-4 w-4 accent-blue-600"
        />
        {platform}
      </label>
    ))}
  </div>

  <p className="mt-3 text-xs text-slate-500">
    Selected: {selectedPlatforms.length} platform(s)
  </p>
</div>
{selectedPlatforms.length > 0 && (
  <div className="mt-4 rounded-xl border border-slate-200 p-4">
    <h3 className="mb-3 text-sm font-bold text-slate-800">
      Customize Captions
    </h3>

    {selectedPlatforms.map((platform) => (
      <div key={platform} className="mb-4">
        <label className="mb-2 block text-sm font-semibold text-slate-700">
          {platform} Caption
        </label>

        <textarea
          value={platformCaptions[platform] ?? caption}
          onChange={(event) =>
            setPlatformCaptions({
              ...platformCaptions,
              [platform]: event.target.value,
            })
          }
          placeholder={`Write a caption for ${platform}...`}
          className="min-h-24 w-full rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
        />
      </div>
    ))}
  </div>
)}
{mediaPreview && (
  <div className="mt-4 rounded-xl border border-slate-200 p-3">
    <p className="mb-2 text-sm font-semibold text-slate-700">
      Media Preview
    </p>

    {(selectedFile?.type.startsWith("video/") ||
      /\.(mp4|webm|ogg|mov|m4v)$/i.test(
        selectedFile?.name || existingMediaName
      )) ? (
      <video
        src={mediaPreview}
        controls
        className="max-h-64 w-full rounded-lg"
      />
    ) : (
      <img
        src={mediaPreview}
        alt="Media preview"
        className="max-h-64 w-full rounded-lg object-contain"
      />
    )}

    <p className="mt-2 text-xs text-slate-500">
      {selectedFile?.name || existingMediaName}
    </p>

    {selectedFile && (
      <button
        type="button"
        onClick={() => {
          setSelectedFile(null);
          setMediaPreview("");
          setExistingMediaName("");
          if (fileInputRef.current) {
            fileInputRef.current.value = "";
          }
        }}
        className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-100"
      >
        Remove Media
      </button>
    )}
  </div>
)}
    <div className="mt-5 rounded-xl border border-slate-200 p-4">
  <h3 className="mb-3 text-sm font-bold text-slate-800">
    Schedule Your Post
  </h3>

  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
    <div>
      <label className="mb-2 block text-sm font-medium">
        Publishing Date
      </label>
      <input
        type="date"
        value={scheduledDate}
        onChange={(event) => setScheduledDate(event.target.value)}
        className="w-full rounded-lg border border-slate-300 p-3 text-sm"
      />
    </div>

    <div>
      <label className="mb-2 block text-sm font-medium">
        Publishing Time
      </label>
      <input
        type="time"
        value={scheduledTime}
        onChange={(event) => setScheduledTime(event.target.value)}
        className="w-full rounded-lg border border-slate-300 p-3 text-sm"
      />
    </div>
  </div>

  <p className="mt-3 text-xs text-slate-500">
    Choose when you want your post to be published.
  </p>
</div>            
                <div className="mt-4 flex justify-between gap-3">
                  <button
                    onClick={() => setShowComposer(false)}
                    className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => setShowPreview(true)}
                    disabled={!caption.trim()}
                    className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Preview Post
                  </button>
                </div>
                {notice && (
                  <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">
                    {notice}
                  </p>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
