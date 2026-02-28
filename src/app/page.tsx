"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";

type State = "input" | "loading" | "results";

interface GitData {
  name: string;
  login: string;
  avatar: string;
  bio: string;
  publicRepos: number;
  followers: number;
  following: number;
  createdAt: string;
  topLangs: { name: string; count: number; color: string }[];
  totalStars: number;
  forkedRepos: number;
  originalRepos: number;
  hasReadme: boolean;
}

interface RoastResult {
  score: number;
  title: string;
  roasts: string[];
  stats: { label: string; value: string; emoji: string }[];
  tips: string[];
}

const LANG_COLORS: Record<string, string> = {
  JavaScript: "#f1e05a", TypeScript: "#3178c6", Python: "#3572A5", Java: "#b07219",
  "C++": "#f34b7d", C: "#555555", Go: "#00ADD8", Rust: "#dea584", Ruby: "#701516",
  PHP: "#4F5D95", Swift: "#F05138", Kotlin: "#A97BFF", HTML: "#e34c26", CSS: "#563d7c",
  Shell: "#89e051", Dart: "#00B4AB", Vue: "#41b883", Svelte: "#ff3e00",
};

const MSGS = [
  "Stalking your GitHub...",
  "Reading your spaghetti code...",
  "Counting your abandoned repos...",
  "Analyzing your commit messages...",
  "Preparing maximum damage...",
];

async function fetchGitHub(username: string): Promise<GitData> {
  const [user, repos] = await Promise.all([
    fetch(`https://api.github.com/users/${username}`).then(r => { if (!r.ok) throw new Error("User not found"); return r.json(); }),
    fetch(`https://api.github.com/users/${username}/repos?per_page=100&sort=updated`).then(r => r.json()),
  ]);

  const langMap: Record<string, number> = {};
  let totalStars = 0;
  let forked = 0;
  let original = 0;

  for (const repo of repos) {
    if (repo.language) langMap[repo.language] = (langMap[repo.language] || 0) + 1;
    totalStars += repo.stargazers_count || 0;
    if (repo.fork) forked++; else original++;
  }

  const topLangs = Object.entries(langMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count, color: LANG_COLORS[name] || "#888" }));

  const hasReadme = repos.some((r: { name: string }) => r.name.toLowerCase() === username.toLowerCase());

  return {
    name: user.name || user.login,
    login: user.login,
    avatar: user.avatar_url,
    bio: user.bio || "",
    publicRepos: user.public_repos,
    followers: user.followers,
    following: user.following,
    createdAt: user.created_at,
    topLangs,
    totalStars,
    forkedRepos: forked,
    originalRepos: original,
    hasReadme,
  };
}

function generateRoast(data: GitData): RoastResult {
  const roasts: string[] = [];
  let score = 50;
  const tips: string[] = [];

  // Account age
  const years = Math.floor((Date.now() - new Date(data.createdAt).getTime()) / (365.25 * 24 * 60 * 60 * 1000));

  // Repos
  if (data.publicRepos === 0) {
    roasts.push("Zero public repos. Your GitHub is basically a LinkedIn account with extra steps. What are you even doing here?");
    score -= 30;
    tips.push("Start with ONE project. Even a todo app. Anything.");
  } else if (data.publicRepos < 5) {
    roasts.push(`${data.publicRepos} repos in ${years} years? That's not a GitHub profile, that's a cry for help. Even your 'Hello World' repos look lonely.`);
    score -= 15;
    tips.push("Build more projects. Quality matters but so does showing up.");
  } else if (data.publicRepos > 80) {
    roasts.push(`${data.publicRepos} repos?! You're not productive, you're a digital hoarder. Half of these are probably abandoned 'my-awesome-project-v2-final-FINAL' repos.`);
    score += 5;
    tips.push("Archive or delete repos you'll never touch again. Curate your profile.");
  } else {
    score += 10;
  }

  // Stars
  if (data.totalStars === 0) {
    roasts.push("Zero stars across all repos. The void stares back, and even it doesn't want to star your code. Your repos are the developer equivalent of talking to yourself.");
    score -= 20;
    tips.push("Build something useful for others, not just yourself.");
  } else if (data.totalStars < 10) {
    roasts.push(`${data.totalStars} total stars. Your mom probably accounts for half of those. Even bots have more engagement than your repos.`);
    score -= 10;
  } else if (data.totalStars > 100) {
    roasts.push(`${data.totalStars} stars? Ok, you've got some clout. But let's be honest, one viral repo doesn't make you Linus Torvalds. Don't let it go to your head.`);
    score += 20;
  } else {
    roasts.push(`${data.totalStars} stars. Respectable, but you're not exactly trending. You're the indie band of GitHub, a few fans, zero mainstream recognition.`);
    score += 5;
  }

  // Forks ratio
  if (data.forkedRepos > data.originalRepos && data.publicRepos > 3) {
    roasts.push(`${data.forkedRepos} forked repos vs ${data.originalRepos} original. You're not a developer, you're a collector. Your GitHub looks like a museum of other people's work.`);
    score -= 15;
    tips.push("Stop forking, start building. Original work > collecting repos.");
  }

  // Languages
  if (data.topLangs.length === 0) {
    roasts.push("No languages detected. Your repos are so empty even GitHub doesn't know what you code in. Are you sure you're a developer?");
    score -= 20;
  } else if (data.topLangs[0]?.name === "HTML") {
    roasts.push("Your top language is HTML. HTML. Not even CSS to go with it. You're basically writing fancy emails and calling it programming.");
    score -= 10;
  } else if (data.topLangs[0]?.name === "JavaScript") {
    roasts.push("JavaScript main? Welcome to the largest and most chaotic developer club on Earth. Your node_modules folder has more code than you've ever written. Congrats.");
    score += 5;
  } else if (data.topLangs[0]?.name === "Python") {
    roasts.push("Python dev? Let me guess, data science tutorials and abandoned ML projects? Your imports are longer than your actual code.");
    score += 5;
  } else if (data.topLangs[0]?.name === "TypeScript") {
    roasts.push("TypeScript main. You're that person who adds types to everything, including their grocery list. 'string | undefined' is your love language.");
    score += 10;
  }

  // Followers
  if (data.followers === 0) {
    roasts.push("Zero followers. Even your git clone doesn't follow you. Your profile has the social presence of a 404 page.");
    score -= 10;
    tips.push("Engage with the community. Star repos, contribute to open source.");
  } else if (data.followers > data.following * 3 && data.followers > 50) {
    roasts.push(`${data.followers} followers with only ${data.following} following? The influencer energy is strong. Or you just followed the 'don't follow back' strategy from Twitter.`);
    score += 15;
  } else if (data.following > data.followers * 5) {
    roasts.push(`Following ${data.following} people but only ${data.followers} follow you back? That's the GitHub equivalent of shouting into the void and hearing crickets.`);
    score -= 5;
    tips.push("Focus on building cool stuff. Followers come from great work, not follow spam.");
  }

  // Bio
  if (!data.bio) {
    roasts.push("No bio? You're a mystery wrapped in an enigma wrapped in a blank GitHub profile. Even bots have more personality than this.");
    tips.push("Add a bio. It takes 10 seconds and makes you look alive.");
  }

  // Profile README
  if (!data.hasReadme) {
    tips.push("Create a profile README (repo named after your username). It's free real estate.");
  }

  // Ensure minimum roasts
  if (roasts.length < 3) {
    roasts.push(`Account created ${years} year${years !== 1 ? "s" : ""} ago. ${years > 5 ? "You've been at this a while. Where are the results?" : years < 1 ? "Fresh account energy. Let's see if you stick around." : "Still early. The grind continues."}`);
  }

  score = Math.max(0, Math.min(100, score));
  if (tips.length === 0) tips.push("Keep building. Consistency beats talent.");

  let title: string;
  if (score >= 80) title = "GitHub Gigachad";
  else if (score >= 60) title = "Respectable Dev";
  else if (score >= 40) title = "Work In Progress";
  else if (score >= 20) title = "Digital Tourist";
  else title = "404: Developer Not Found";

  const stats = [
    { label: "Repos", value: String(data.publicRepos), emoji: "📦" },
    { label: "Stars", value: String(data.totalStars), emoji: "⭐" },
    { label: "Followers", value: String(data.followers), emoji: "👥" },
    { label: "Since", value: String(years) + "y", emoji: "📅" },
  ];

  return { score, title, roasts, stats, tips };
}

function scoreColor(s: number) { return s >= 70 ? "var(--green)" : s >= 45 ? "var(--yellow)" : s >= 25 ? "var(--orange)" : "var(--pink)"; }
function scoreEmoji(s: number) { return s >= 70 ? "🏆" : s >= 45 ? "😐" : s >= 25 ? "😬" : "💀"; }

const EXAMPLES = ["torvalds", "gaearon", "sindresorhus", "yyx990803", "hasniw"];

export default function Home() {
  const [state, setState] = useState<State>("input");
  const [username, setUsername] = useState("");
  const [gitData, setGitData] = useState<GitData | null>(null);
  const [result, setResult] = useState<RoastResult | null>(null);
  const [progress, setProgress] = useState(0);
  const [msg, setMsg] = useState(MSGS[0]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const go = useCallback(async () => {
    const u = username.trim().replace("@", "");
    if (!u) return;
    setError("");
    setState("loading"); setProgress(0); setMsg(MSGS[0]);

    let p = 0, mi = 0;
    const iv = setInterval(() => {
      p += Math.random() * 6 + 2;
      if (p > 85) p = 85;
      setProgress(p);
      const ni = Math.min(Math.floor(p / 17), MSGS.length - 1);
      if (ni !== mi) { mi = ni; setMsg(MSGS[mi]); }
    }, 200);

    try {
      const data = await fetchGitHub(u);
      clearInterval(iv);
      setProgress(100); setMsg("Roast ready!");
      setGitData(data);
      setTimeout(() => { setResult(generateRoast(data)); setState("results"); }, 500);
    } catch {
      clearInterval(iv);
      setError("User not found. Check the username.");
      setState("input");
    }
  }, [username]);

  const reset = useCallback(() => { setState("input"); setResult(null); setGitData(null); setCopied(false); setError(""); }, []);

  const share = useCallback(() => {
    if (!result || !gitData) return;
    const txt = `Git Roast 🔥\n\n@${gitData.login}: ${result.title} (${result.score}/100)\n\n"${result.roasts[0]}"\n\nGet roasted → gitroast.dev`;
    navigator.clipboard.writeText(txt).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  }, [result, gitData]);

  return (
    <main style={{ position: "relative", minHeight: "100vh", zIndex: 1 }}>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "40px 20px" }}>
        <AnimatePresence mode="wait">
          {/* INPUT */}
          {state === "input" && (
            <motion.div key="in" style={{ width: "100%", maxWidth: 580, textAlign: "center" }}
              initial={{ opacity: 0, y: 50 }} animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -30, transition: { duration: 0.2 } }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>

              <motion.div className="status-pill" style={{ marginBottom: 28 }}
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.15 }}>
                <span style={{ fontSize: 14 }}>🔥</span>
                <span style={{ fontSize: 13, color: "var(--muted)" }}>GitHub Profile Roaster</span>
              </motion.div>

              <h1 style={{ fontSize: "clamp(2.8rem, 8vw, 5rem)", fontWeight: 700, lineHeight: 0.95, letterSpacing: "-0.05em", color: "var(--dark)" }}>
                Get your<br />
                <span style={{ color: "var(--orange)" }}>GitHub</span> roasted
              </h1>

              <motion.p style={{ marginTop: 20, fontSize: 17, color: "var(--muted)", maxWidth: 400, margin: "20px auto 0" }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                Enter a username. We'll judge everything.
              </motion.p>

              <motion.div style={{ marginTop: 40, display: "flex", gap: 12, flexWrap: "wrap" }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                <input type="text" value={username} onChange={e => setUsername(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && go()}
                  placeholder="github username..."
                  className="input-hero" style={{ flex: 1, minWidth: 200 }}
                  autoFocus />
                <button onClick={go} disabled={!username.trim()} className="btn-primary" style={{ fontSize: 16 }}>
                  Roast me →
                </button>
              </motion.div>

              {error && (
                <motion.p style={{ marginTop: 12, fontSize: 14, color: "var(--pink)", fontWeight: 600 }}
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  {error}
                </motion.p>
              )}

              <motion.div style={{ marginTop: 20, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                {EXAMPLES.map(u => (
                  <button key={u} onClick={() => setUsername(u)} className="quick-btn">@{u}</button>
                ))}
              </motion.div>
            </motion.div>
          )}

          {/* LOADING */}
          {state === "loading" && (
            <motion.div key="ld" className="card" style={{ width: "100%", maxWidth: 460, padding: 36, textAlign: "center" }}
              initial={{ opacity: 0, scale: 0.95, rotate: -1 }} animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.4 }}>
              <motion.span style={{ fontSize: 48, display: "block" }}
                animate={{ rotate: [0, 10, -10, 10, 0] }}
                transition={{ duration: 0.5, repeat: Infinity, repeatDelay: 1 }}>🔍</motion.span>
              <h2 style={{ marginTop: 16, fontSize: 20, fontWeight: 700, color: "var(--dark)" }}>
                Stalking <span style={{ color: "var(--orange)" }}>@{username.trim()}</span>
              </h2>
              <motion.p key={msg} style={{ marginTop: 8, fontSize: 14, color: "var(--muted)" }}
                initial={{ opacity: 0, y: 3 }} animate={{ opacity: 1, y: 0 }}>{msg}</motion.p>
              <div className="progress-track" style={{ marginTop: 24 }}>
                <div className="progress-fill" style={{ width: `${progress}%` }} />
              </div>
            </motion.div>
          )}

          {/* RESULTS */}
          {state === "results" && result && gitData && (
            <motion.div key="res" style={{ width: "100%", maxWidth: 680 }}
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>

              {/* Profile + Score */}
              <motion.div className="card" style={{ padding: 36, textAlign: "center", marginBottom: 20 }}
                initial={{ scale: 0.9, rotate: -2 }} animate={{ scale: 1, rotate: 0 }}
                transition={{ delay: 0.1, type: "spring", stiffness: 200 }}>
                <img src={gitData.avatar} alt={gitData.login}
                  style={{ width: 80, height: 80, borderRadius: "50%", border: "3px solid var(--dark)", margin: "0 auto" }} />
                <div style={{ marginTop: 12, fontSize: 24, fontWeight: 700, color: "var(--dark)" }}>{gitData.name}</div>
                <div style={{ fontSize: 15, color: "var(--muted)" }}>@{gitData.login}</div>
                {gitData.bio && <div style={{ marginTop: 8, fontSize: 14, color: "var(--muted)", fontStyle: "italic" }}>&ldquo;{gitData.bio}&rdquo;</div>}

                <div style={{ marginTop: 20 }}>
                  <span style={{ fontSize: 64, display: "block" }}>{scoreEmoji(result.score)}</span>
                  <div style={{ fontSize: "clamp(4rem, 10vw, 6rem)", fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", color: scoreColor(result.score), lineHeight: 0.9 }}>
                    {result.score}<span style={{ fontSize: "0.4em" }}>/100</span>
                  </div>
                  <div style={{ marginTop: 8, display: "inline-block", padding: "6px 18px", borderRadius: 10, border: "2px solid var(--dark)", background: scoreColor(result.score) + "15", fontSize: 14, fontWeight: 700, color: scoreColor(result.score) }}>
                    {result.title}
                  </div>
                </div>

                {/* Stats */}
                <div style={{ marginTop: 24, display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                  {result.stats.map(s => (
                    <div key={s.label} style={{ padding: 12, borderRadius: 12, background: "var(--light)", border: "2px solid rgba(0,0,0,0.06)" }}>
                      <div style={{ fontSize: 20 }}>{s.emoji}</div>
                      <div style={{ fontSize: 18, fontWeight: 800, fontFamily: "'JetBrains Mono', monospace", color: "var(--dark)" }}>{s.value}</div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: "var(--muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.label}</div>
                    </div>
                  ))}
                </div>

                {/* Languages */}
                {gitData.topLangs.length > 0 && (
                  <div style={{ marginTop: 20, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 8 }}>
                    {gitData.topLangs.map(l => (
                      <div key={l.name} style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 14px", borderRadius: 100, border: "2px solid rgba(0,0,0,0.08)", fontSize: 13, fontWeight: 600 }}>
                        <span style={{ width: 8, height: 8, borderRadius: "50%", background: l.color }} />
                        {l.name} <span style={{ color: "var(--muted)", fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>({l.count})</span>
                      </div>
                    ))}
                  </div>
                )}
              </motion.div>

              {/* Roasts */}
              <motion.div className="card-flat" style={{ padding: 0, marginBottom: 20, overflow: "hidden" }}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                <div style={{ padding: "16px 24px", borderBottom: "2px solid var(--dark)", background: "var(--orange)", color: "white", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                  🔥 The Roast
                </div>
                <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
                  {result.roasts.map((r, i) => (
                    <motion.p key={i} style={{ fontSize: 15, lineHeight: 1.7, color: "var(--dark)", fontStyle: "italic", paddingBottom: i < result.roasts.length - 1 ? 16 : 0, borderBottom: i < result.roasts.length - 1 ? "1px solid rgba(0,0,0,0.06)" : "none" }}
                      initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.15 }}>
                      &ldquo;{r}&rdquo;
                    </motion.p>
                  ))}
                </div>
              </motion.div>

              {/* Tips */}
              {result.tips.length > 0 && (
                <motion.div className="card-flat" style={{ padding: 0, marginBottom: 20, overflow: "hidden" }}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
                  <div style={{ padding: "16px 24px", borderBottom: "2px solid var(--dark)", background: "var(--green)", color: "white", fontWeight: 700, fontSize: 13, textTransform: "uppercase", letterSpacing: "0.1em" }}>
                    💡 Tips
                  </div>
                  <div style={{ padding: 24 }}>
                    {result.tips.map((tip, i) => (
                      <motion.div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 14, padding: "12px 0", borderBottom: i < result.tips.length - 1 ? "1px solid rgba(0,0,0,0.08)" : "none" }}
                        initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.1 }}>
                        <span style={{ fontSize: 20, lineHeight: 1 }}>→</span>
                        <span style={{ fontSize: 15, color: "var(--dark)", lineHeight: 1.5 }}>{tip}</span>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Actions */}
              <motion.div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.8 }}>
                <button onClick={share} className="btn-secondary" style={{ flex: 1, minWidth: 140 }}>
                  {copied ? "✅ Copied!" : "📋 Share roast"}
                </button>
                <button onClick={reset} className="btn-primary" style={{ flex: 1, minWidth: 140 }}>
                  Roast someone else →
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <footer style={{ position: "absolute", bottom: 24 }}>
          <a href="https://x.com/wasss_im" target="_blank" rel="noopener noreferrer"
            style={{ fontSize: 13, color: "var(--muted)", textDecoration: "none", fontWeight: 600 }}>
            Built by @wasss_im
          </a>
        </footer>
      </div>
    </main>
  );
}
