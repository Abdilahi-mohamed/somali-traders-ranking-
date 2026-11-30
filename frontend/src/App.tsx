import { useEffect, useState, type ChangeEvent, type FormEvent, type InputHTMLAttributes } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import type { Trader } from "./types";

type RegistrationProfile = {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  country: string;
  profilePicture: string;
};

type RegistrationAccount = {
  type: "forex";
  platform: "MT4" | "MT5";
  brokerName: string;
  server: string;
  accountNumber: string;
  showBalance: boolean;
};

type DemoLeaderboardEntry = {
  id: string;
  name: string;
  username: string;
  country: string;
  platform: string;
  account: string;
};

type DemoLeaderboardTrader = Trader & {
  demo: {
    position: number;
    totalTrades: number;
    tradingPeriod: string;
  };
};

type SelectedLeaderboardTrader = {
  trader: Trader | DemoLeaderboardTrader;
  rank: number;
};

type ThemeMode = "dark" | "light";

const themeStorageKey = "somalitraders-theme";

function demoPortrait(background: string, skin: string, hair: string, shirt: string) {
  const image = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" rx="48" fill="${background}"/><path d="M12 96c3-20 16-31 36-31s33 11 36 31" fill="${shirt}"/><path d="M31 40c0-15 7-24 18-24 13 0 19 9 19 24v10c0 14-8 23-19 23S31 64 31 50z" fill="${skin}"/><path d="M29 43c-3-18 6-31 20-31 15 0 24 11 21 29l-4-7c-8 0-17-4-22-10-3 7-8 12-15 15z" fill="${hair}"/><path d="M40 48h2m15 0h2" stroke="#382a28" stroke-width="3" stroke-linecap="round"/><path d="M44 59c3 2 7 2 10 0" fill="none" stroke="#8a5148" stroke-width="2" stroke-linecap="round"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(image)}`;
}

const demoLeaderboardTraders: DemoLeaderboardTrader[] = [
  { id: "demo-ayaan-jama", username: "demo_ayaan_jama", name: "Ayaan Jama", initials: "AJ", country: "Somalia", profilePicture: demoPortrait("#d7efe5", "#8d5c43", "#202126", "#0f766e"), account: "Pepperstone", platform: "MT5", roi: 148.6, drawdown: 8.7, winRate: 68.2, balance: 24860, pnl: 14860, currency: "USD", demo: { position: 1, totalTrades: 642, tradingPeriod: "Jan 2024 – Oct 2025" } },
  { id: "demo-abdirahman-noor", username: "demo_abdirahman_noor", name: "Abdirahman Noor", initials: "AN", country: "Kenya", profilePicture: demoPortrait("#e2e8f0", "#704b37", "#17191d", "#334155"), account: "IC Markets", platform: "MT5", roi: 112.4, drawdown: 10.1, winRate: 64.8, balance: 21240, pnl: 11240, currency: "USD", demo: { position: 2, totalTrades: 518, tradingPeriod: "Mar 2024 – Oct 2025" } },
  { id: "demo-sahra-mohamed", username: "demo_sahra_mohamed", name: "Sahra Mohamed", initials: "SM", country: "Djibouti", profilePicture: demoPortrait("#f5e6d5", "#95664f", "#252329", "#9a3412"), account: "Exness", platform: "MT5", roi: 94.8, drawdown: 7.9, winRate: 71.3, balance: 19480, pnl: 9480, currency: "USD", demo: { position: 3, totalTrades: 734, tradingPeriod: "Feb 2024 – Oct 2025" } },
  { id: "demo-yusuf-hassan", username: "demo_yusuf_hassan", name: "Yusuf Hassan", initials: "YH", country: "Ethiopia", profilePicture: demoPortrait("#dbeafe", "#80543f", "#292321", "#1d4ed8"), account: "HFM", platform: "MT4", roi: 81.2, drawdown: 12.4, winRate: 62.7, balance: 18120, pnl: 8120, currency: "USD", demo: { position: 4, totalTrades: 486, tradingPeriod: "Apr 2024 – Oct 2025" } },
  { id: "demo-hodan-ali", username: "demo_hodan_ali", name: "Hodan Ali", initials: "HA", country: "Tanzania", profilePicture: demoPortrait("#fce7f3", "#9b6b50", "#292427", "#be185d"), account: "XM", platform: "MT5", roi: 68.7, drawdown: 9.6, winRate: 66.1, balance: 16870, pnl: 6870, currency: "USD", demo: { position: 5, totalTrades: 593, tradingPeriod: "May 2024 – Oct 2025" } },
  { id: "demo-mohamed-aden", username: "demo_mohamed_aden", name: "Mohamed Aden", initials: "MA", country: "Uganda", profilePicture: demoPortrait("#e0f2fe", "#754b39", "#1d1b1b", "#0369a1"), account: "AvaTrade", platform: "MT5", roi: 54.3, drawdown: 14.2, winRate: 59.8, balance: 15430, pnl: 5430, currency: "USD", demo: { position: 6, totalTrades: 407, tradingPeriod: "Jan 2024 – Oct 2025" } },
  { id: "demo-fadumo-omar", username: "demo_fadumo_omar", name: "Fadumo Omar", initials: "FO", country: "Rwanda", profilePicture: demoPortrait("#ede9fe", "#8c5e47", "#28252b", "#6d28d9"), account: "FXTM", platform: "MT4", roi: 42.6, drawdown: 11.8, winRate: 63.4, balance: 14260, pnl: 4260, currency: "USD", demo: { position: 7, totalTrades: 352, tradingPeriod: "Jun 2024 – Oct 2025" } },
  { id: "demo-ismail-warsame", username: "demo_ismail_warsame", name: "Ismail Warsame", initials: "IW", country: "South Africa", profilePicture: demoPortrait("#dcfce7", "#85563d", "#1f1d1c", "#15803d"), account: "OANDA", platform: "MT5", roi: 31.8, drawdown: 16.3, winRate: 57.6, balance: 13180, pnl: 3180, currency: "USD", demo: { position: 8, totalTrades: 298, tradingPeriod: "Aug 2024 – Oct 2025" } },
  { id: "demo-nimco-abdi", username: "demo_nimco_abdi", name: "Nimco Abdi", initials: "NA", country: "Nigeria", profilePicture: demoPortrait("#ffedd5", "#99644c", "#252126", "#c2410c"), account: "FP Markets", platform: "MT5", roi: 24.5, drawdown: 13.1, winRate: 61.2, balance: 12450, pnl: 2450, currency: "USD", demo: { position: 9, totalTrades: 276, tradingPeriod: "Sep 2024 – Oct 2025" } },
  { id: "demo-mustafa-isak", username: "demo_mustafa_isak", name: "Mustafa Isak", initials: "MI", country: "Ghana", profilePicture: demoPortrait("#fef3c7", "#795039", "#272321", "#a16207"), account: "Tickmill", platform: "MT4", roi: 18.9, drawdown: 17.5, winRate: 55.9, balance: 11890, pnl: 1890, currency: "USD", demo: { position: 10, totalTrades: 221, tradingPeriod: "Oct 2024 – Oct 2025" } }
];

type OwnerTraderProfile = {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  country: string;
  profilePicture: string | null;
};

const registrationFieldLabels: Record<string, string> = {
  fullName: "Full name",
  username: "Username",
  email: "Email address",
  phone: "Phone number",
  country: "Country",
  profilePicture: "Profile picture",
  password: "Password",
  consent: "Consent",
  "account.brokerName": "Broker name",
  "account.server": "Broker server",
  "account.accountNumber": "Account Login ID",
  "account.investorPassword": "Investor Password"
};

function registrationIssuesMessage(issues: unknown) {
  if (!Array.isArray(issues)) return "";
  const details = issues.flatMap((issue) => {
    if (typeof issue !== "object" || issue === null || !("message" in issue) || typeof issue.message !== "string") return [];
    const path = "path" in issue && Array.isArray(issue.path)
      ? issue.path.filter((part: unknown): part is string => typeof part === "string").join(".")
      : "";
    const label = registrationFieldLabels[path] ?? (path || "Registration details");
    return [`${label}: ${issue.message}`];
  });
  return details.join("; ");
}

const api = async <T,>(path: string): Promise<T> => {
  const response = await fetch(path, { credentials: "include" });
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json() as Promise<T>;
};

function Icon({ children }: { children: string }) {
  return <span className="material-symbols-outlined icon" aria-hidden="true">{children}</span>;
}

function BrandLogo() {
  return <span className="brand-logo"><img src="/somtraders-logo.png" width={300} height={100} alt="SomaliTraders Rank logo" /></span>;
}

function connectionStatusLabel(status: string) {
  if (status === "connecting" || status === "pending_verification") return "Verifying";
  if (status === "connected") return "Connected";
  if (status === "verified_real") return "Verified";
  if (status === "demo_account" || status === "contest_account") return "Rejected";
  if (status === "connection_failed") return "Connection Failed";
  if (status === "disconnected" || status === "not_connected") return "Disconnected";
  if (status === "integration_not_configured") return "Connection Unavailable";
  return "Verifying";
}

function readProfilePicture(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read the selected profile picture."));
    };
    reader.onerror = () => reject(new Error("Could not read the selected profile picture."));
    reader.readAsDataURL(file);
  });
}

function PasswordInput(props: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if ("value" in props && !props.value) setVisible(false);
  }, [props.value]);
  return <span className="password-input">
    <input {...props} type={visible ? "text" : "password"} />
    <button
      className="password-toggle"
      type="button"
      aria-label={visible ? "Hide password" : "Show password"}
      aria-pressed={visible}
      onClick={() => setVisible((current) => !current)}
    >
      <Icon>{visible ? "visibility_off" : "visibility"}</Icon>
    </button>
  </span>;
}

function ThemeToggle({ theme, onToggle }: { theme: ThemeMode; onToggle: () => void }) {
  const nextTheme = theme === "dark" ? "light" : "dark";
  return <button className="theme-toggle" type="button" aria-label={`Switch to ${nextTheme} mode`} aria-pressed={theme === "dark"} title={`Switch to ${nextTheme} mode`} onClick={onToggle}>
    <Icon>{theme === "dark" ? "light_mode" : "dark_mode"}</Icon>
  </button>;
}

function Header({ theme, onToggleTheme }: { theme: ThemeMode; onToggleTheme: () => void }) {
  return <header className="topbar">
    <Link className="brand" to="/"><BrandLogo /></Link>
    <nav className="topnav">
      <NavLink to="/">Leaderboard</NavLink>
      <NavLink to="/register">Register as trader</NavLink>
      <NavLink to="/dashboard">Trader portal</NavLink>
    </nav>
    <div className="top-actions"><ThemeToggle theme={theme} onToggle={onToggleTheme} /><Link className="button button-primary small" to="/register">Register <Icon>arrow_forward</Icon></Link></div>
  </header>;
}

function App() {
  const location = useLocation();
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [themeLoaded, setThemeLoaded] = useState(false);
  const isDashboard = location.pathname === "/dashboard" || location.pathname.startsWith("/admin");
  const isAdminConsole = location.pathname === "/admin";
  useEffect(() => {
    const savedTheme = window.localStorage.getItem(themeStorageKey);
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    setThemeLoaded(true);
  }, []);
  useEffect(() => {
    if (!themeLoaded) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem(themeStorageKey, theme);
  }, [theme, themeLoaded]);
  const toggleTheme = () => setTheme((current) => current === "dark" ? "light" : "dark");
  return <>{isAdminConsole ? null : isDashboard
    ? <PortalHeader theme={theme} onToggleTheme={toggleTheme} />
    : <Header theme={theme} onToggleTheme={toggleTheme} />}<Routes>
    <Route path="/" element={<Leaderboard />} />
    <Route path="/register" element={<Register />} />
    <Route path="/dashboard" element={<TraderDashboard />} />
    <Route path="/admin/login" element={<AdminLogin />} />
    <Route path="/admin" element={<AdminGate theme={theme} onToggleTheme={toggleTheme} />} />
    <Route path="*" element={<Leaderboard />} />
  </Routes></>;
}

function PortalHeader({ theme, onToggleTheme }: { theme: ThemeMode; onToggleTheme: () => void }) {
  return <header className="portal-header"><Link className="brand" to="/"><BrandLogo /></Link><nav className="portal-nav"><NavLink to="/dashboard">Overview</NavLink><a href="#accounts">Trading accounts</a></nav><div className="top-actions"><ThemeToggle theme={theme} onToggle={onToggleTheme} /><span className="live-pill">Read-only account data</span><Link className="button button-light small" to="/">Public leaderboard</Link></div></header>;
}

function useApi<T>(path: string, reload = 0) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setData(null);
    setError("");
    api<T>(path).then((result) => {
      if (active) setData(result);
    }).catch((cause: Error) => {
      if (active) setError(cause.message);
    });
    return () => { active = false; };
  }, [path, reload]);
  return { data, error };
}

function LoadError({ message }: { message: string }) {
  return <div className="notice error-notice">Could not load live data: {message}. Start the backend API and refresh.</div>;
}

function Leaderboard() {
  const [leaderboardReload, setLeaderboardReload] = useState(0);
  const { data, error } = useApi<{ traders: Trader[]; total: number }>("/api/leaderboard", leaderboardReload);
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [country, setCountry] = useState("all");
  const [selectedTrader, setSelectedTrader] = useState<SelectedLeaderboardTrader | null>(null);
  const [manageSelectedTrader, setManageSelectedTrader] = useState(false);
  const [ownerProfile, setOwnerProfile] = useState<OwnerTraderProfile | null>(null);
  const [deletedTraderIds, setDeletedTraderIds] = useState<Record<string, boolean>>({});
  const [profileToken, setProfileToken] = useState("");
  useEffect(() => {
    const token = sessionStorage.getItem("traderAccessToken") ?? "";
    if (!token) return;
    let active = true;
    setProfileToken(token);
    fetch("/api/trader/profile", { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => {
        if (!response.ok) return;
        const result = await response.json() as { profile?: OwnerTraderProfile };
        if (active && result.profile) setOwnerProfile(result.profile);
      })
      .catch(() => {
        if (active) setOwnerProfile(null);
      });
    return () => { active = false; };
  }, []);
  const verifiedTraders = (data?.traders ?? []).filter((trader) => !deletedTraderIds[trader.id]);
  const countriesRepresented = new Set([...verifiedTraders, ...demoLeaderboardTraders].map((trader) => trader.country.trim().toLocaleLowerCase()).filter(Boolean)).size;
  const positiveRoiCount = verifiedTraders.filter((trader) => Number.isFinite(trader.roi) && trader.roi > 0).length;
  const accountsWithPnl = verifiedTraders.filter((trader) => typeof trader.pnl === "number" && Number.isFinite(trader.pnl)).length;
  const matchesFilters = (trader: Trader) =>
    trader.name.toLowerCase().includes(query.toLowerCase()) &&
    (country === "all" || trader.country.toLowerCase() === country.toLowerCase());
  const matchingVerifiedTraders = verifiedTraders.filter(matchesFilters);
  const matchingDemoTraders = demoLeaderboardTraders.filter(matchesFilters);
  const rows = [...matchingVerifiedTraders, ...matchingDemoTraders];
  return <main className="public-page">
    <section className="ranking-hero">
      <div className="ranking-hero-copy">
        <div className="ranking-hero-status"><span><i />Verified Real accounts only</span><span><Icon>lock</Icon>Read-only broker data</span></div>
        <div className="ranking-hero-title-row"><h1>SomaliTraders <span>Rank</span></h1><BrandLogo /></div>
        <p>Explore provider-verified trading performance and compare eligible trader accounts. Performance metrics appear only when confirmed broker data is available.</p>
        <div className="ranking-hero-actions"><a className="button button-primary" href="#leaderboard-table"><Icon>leaderboard</Icon> Explore leaderboard</a><Link className="button button-light" to="/register"><Icon>person_add</Icon> Register as a trader</Link></div>
      </div>
      <div className="leaderboard-metrics" aria-label="Verified leaderboard data">
        <div><span>Verified accounts</span><b>{verifiedTraders.length.toLocaleString()}</b><small>Provider-confirmed Real accounts</small></div>
        <div><span>Countries represented</span><b>{countriesRepresented.toLocaleString()}</b><small>From listed trader profiles</small></div>
        <div><span>Positive ROI accounts</span><b>{positiveRoiCount.toLocaleString()}</b><small>Based on current verified data</small></div>
        <div><span>Accounts with P&amp;L</span><b>{accountsWithPnl.toLocaleString()}</b><small>Provider-reported values</small></div>
      </div>
    </section>
    {error && <LoadError message={error} />}
    <section className="leaderboard-section">
      <section className="filter-panel">
        <form className="filter-main leaderboard-search" onSubmit={(event) => { event.preventDefault(); setQuery(searchInput.trim()); }}>
          <label className="searchbox"><Icon>search</Icon><input aria-label="Search traders by name" placeholder="Search trader name..." value={searchInput} onChange={(event) => setSearchInput(event.target.value)} /></label>
          <button className="button button-primary small" type="submit">Search</button>
          <select aria-label="Filter by country" value={country} onChange={(event) => setCountry(event.target.value)}><option value="all">All countries</option>{[...new Set([...verifiedTraders, ...demoLeaderboardTraders].map((trader) => trader.country))].sort().map((item) => <option value={item.toLowerCase()} key={item}>{item}</option>)}</select>
        </form>
        <div className="tag-row"><span className="eyebrow">Ranking filter</span><span className="chip active-chip"><Icon>verified</Icon> Verified Live/Real + DEMO profiles</span><span className="chip">{rows.length} matching profiles</span></div>
      </section>
      <section className="leader-layout single-leader">
        <div className="table-card" id="leaderboard-table">
          <div className="table-heading"><div><h2 className="public-leaderboard-title">Public Leaderboard</h2><span className="status-tag">{data ? `${verifiedTraders.length.toLocaleString()} verified · ${demoLeaderboardTraders.length} DEMO` : `${demoLeaderboardTraders.length} DEMO · Loading live accounts`}</span></div><span className="sync-status"><Icon>verified_user</Icon> Live verified + DEMO sample profiles</span></div>
          <p className="demo-leaderboard-note">DEMO profiles are fictional examples with illustrative statistics. They are not provider-verified accounts and are ranked separately from live traders.</p>
          <div className="table-scroll"><table className="leader-table"><thead><tr><th>Rank</th><th>Trader &amp; country</th><th>Broker / platform</th><th className="right">ROI</th><th className="right">Total PNL</th><th className="right">Observed Max DD</th><th className="right">Win rate</th><th className="right">Balance</th></tr></thead><tbody>
            {rows.map((trader, index) => {
              const demoDetails = demoLeaderboardTraders.find((demoTrader) => demoTrader.id === trader.id)?.demo;
              const isDemo = Boolean(demoDetails);
              const rank = demoDetails ? demoDetails.position : matchingVerifiedTraders.indexOf(trader) + 1;
              return <tr key={trader.id} onClick={() => setSelectedTrader({ trader, rank })}><td><span className={`rank ${rank <= 3 ? `rank-${rank}` : ""}`}>{rank}</span></td><td><div className="person-cell"><span className="avatar">{trader.profilePicture ? <img src={trader.profilePicture} alt="" /> : trader.initials}</span><span><span className="profile-name-line"><button className="profile-name-button" type="button">{trader.name}</button>{isDemo && <b className="demo-label">DEMO</b>}</span><small>{trader.country}{isDemo ? ` · Demo rank ${rank}` : ""}</small>{demoDetails && <small>{demoDetails.totalTrades.toLocaleString()} trades · {demoDetails.tradingPeriod}</small>}</span></div></td><td><b>{trader.account}</b><small>{trader.platform}{isDemo ? "" : " · Read-only"}</small></td><td className={`right ${trader.roi >= 0 ? "positive" : "negative"}`}>{trader.roi.toFixed(2)}%</td><td className="right">{trader.pnl == null ? "—" : `${trader.pnl.toLocaleString()} ${trader.currency ?? ""}`}</td><td className="right">{trader.drawdown == null ? "—" : `${trader.drawdown.toFixed(2)}%`}</td><td className="right">{trader.winRate == null ? "—" : `${trader.winRate.toFixed(2)}%`}</td><td className="right">{trader.balance == null ? "—" : `${trader.balance.toLocaleString()} ${trader.currency ?? ""}`}</td></tr>;
            })}
            {!rows.length && <tr><td className="empty-row" colSpan={8}>No profiles match your search and country filters.</td></tr>}
          </tbody></table></div>
          <div className="table-footer"><span>Showing {rows.length} profiles · {matchingVerifiedTraders.length} verified · {matchingDemoTraders.length} DEMO</span><span>DEMO profiles are examples only</span></div>
        </div>
      </section>
    </section>
    {selectedTrader && (manageSelectedTrader
      ? <TraderProfileModal
        trader={selectedTrader.trader}
        ownerProfile={ownerProfile}
        accessToken={profileToken}
        onClose={() => { setSelectedTrader(null); setManageSelectedTrader(false); }}
        onUpdated={(profile) => {
          setOwnerProfile(profile);
          setSelectedTrader((current) => current ? { ...current, trader: { ...current.trader, username: profile.username, name: profile.username, country: profile.country, profilePicture: profile.profilePicture } } : null);
          setLeaderboardReload((current) => current + 1);
        }}
        onDeleted={() => {
          setDeletedTraderIds((current) => ({ ...current, [selectedTrader.trader.id]: true }));
          sessionStorage.removeItem("traderAccessToken");
          sessionStorage.removeItem("traderRefreshToken");
          setProfileToken("");
          setOwnerProfile(null);
          setSelectedTrader(null);
          setManageSelectedTrader(false);
          setLeaderboardReload((current) => current + 1);
        }}
      />
      : <TraderProfileDrawer
        selected={selectedTrader}
        ownerProfile={ownerProfile}
        accessToken={profileToken}
        onClose={() => { setSelectedTrader(null); setManageSelectedTrader(false); }}
        onManageProfile={() => setManageSelectedTrader(true)}
      />)}
    <footer className="footer"><span>© 2026 SomaliTraders Rank</span><span>Provider-synchronized metrics · Not financial advice</span><Link to="/dashboard">Trader portal</Link></footer>
  </main>;
}

const demoPerformanceMonths = ["Nov '24", "Dec '24", "Jan '25", "Feb '25", "Mar '25", "Apr '25", "May '25", "Jun '25", "Jul '25", "Aug '25", "Sep '25", "Oct '25"];

function demoPerformanceHistory(trader: DemoLeaderboardTrader) {
  const totalPnl = trader.pnl ?? 0;
  const drawdownMonth = -Math.max(50, Math.round(totalPnl * 0.045));
  const profitToAllocate = totalPnl - drawdownMonth;
  const profitMonths = demoPerformanceMonths.map((_, index) => index).filter((index) => index !== 9);
  const weights = profitMonths.map((index) => 1 + ((index + trader.demo.position * 3) % 5) * 0.16);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let allocatedProfit = 0;
  const monthlyPnl = demoPerformanceMonths.map((_, index) => {
    if (index === 9) return drawdownMonth;
    const profitIndex = profitMonths.indexOf(index);
    if (profitIndex === profitMonths.length - 1) return profitToAllocate - allocatedProfit;
    const amount = Math.round(profitToAllocate * weights[profitIndex] / totalWeight);
    allocatedProfit += amount;
    return amount;
  });
  let balance = (trader.balance ?? 0) - totalPnl;
  return demoPerformanceMonths.map((month, index) => {
    balance += monthlyPnl[index];
    return { month, pnl: monthlyPnl[index], balance };
  });
}

function demoRecentTrades(trader: DemoLeaderboardTrader) {
  const symbols = ["EUR/USD", "XAU/USD", "GBP/JPY", "USD/JPY", "AUD/USD"];
  return symbols.map((symbol, index) => {
    const won = (trader.demo.position * 19 + index * 23) % 100 < (trader.winRate ?? 0);
    const amount = Math.round(Math.max(45, (trader.pnl ?? 0) * (0.004 + index * 0.001)));
    return {
      symbol,
      side: index % 2 === 0 ? "Buy" : "Sell",
      date: `Oct ${28 - index * 3}, 2025`,
      pnl: won ? amount : -amount,
      won
    };
  });
}

function drawerMoney(value: number, currency: string | null) {
  const sign = value < 0 ? "−" : "+";
  return `${sign}${Math.abs(value).toLocaleString()} ${currency ?? "USD"}`;
}

function TraderProfileDrawer({
  selected,
  ownerProfile,
  accessToken,
  onClose,
  onManageProfile
}: {
  selected: SelectedLeaderboardTrader;
  ownerProfile: OwnerTraderProfile | null;
  accessToken: string;
  onClose: () => void;
  onManageProfile: () => void;
}) {
  const { trader, rank } = selected;
  const demo = demoLeaderboardTraders.find((entry) => entry.id === trader.id);
  const isDemo = Boolean(demo);
  const isOwner = Boolean(!isDemo && accessToken && ownerProfile && ownerProfile.username.toLowerCase() === trader.username.toLowerCase());
  const [range, setRange] = useState<3 | 6 | 12>(6);
  const [hoveredMonth, setHoveredMonth] = useState("");
  const [selectedMonth, setSelectedMonth] = useState("");
  const history = demo ? demoPerformanceHistory(demo) : [];
  const visibleHistory = history.slice(-range);
  const activePoint = visibleHistory.find((point) => point.month === hoveredMonth) ?? visibleHistory[visibleHistory.length - 1];
  const recentTrades = demo ? demoRecentTrades(demo) : [];
  const wins = demo ? Math.round(demo.demo.totalTrades * (demo.winRate ?? 0) / 100) : null;
  const losses = demo && wins !== null ? demo.demo.totalTrades - wins : null;
  const maxBalance = Math.max(...visibleHistory.map((point) => point.balance), 1);
  const minBalance = visibleHistory.length ? Math.min(...visibleHistory.map((point) => point.balance)) : 0;
  const balanceRange = Math.max(1, maxBalance - minBalance);
  const chartPoints = visibleHistory.map((point, index) => ({
    ...point,
    x: visibleHistory.length === 1 ? 180 : 28 + index * (304 / (visibleHistory.length - 1)),
    y: 112 - ((point.balance - minBalance) / balanceRange) * 82
  }));
  const linePath = chartPoints.map((point, index) => `${index ? "L" : "M"} ${point.x} ${point.y}`).join(" ");
  const areaPath = chartPoints.length ? `${linePath} L ${chartPoints[chartPoints.length - 1].x} 122 L ${chartPoints[0].x} 122 Z` : "";
  const monthlySummary = history.slice(-6);
  const monthlyMax = Math.max(...monthlySummary.map((point) => Math.abs(point.pnl)), 1);
  const selectedMonthlyPoint = monthlySummary.find((point) => point.month === selectedMonth) ?? monthlySummary[monthlySummary.length - 1];
  const winRate = trader.winRate ?? 0;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    setRange(6);
    setHoveredMonth("");
    setSelectedMonth("");
  }, [trader.id]);

  return <div className="trader-drawer-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <aside className="trader-drawer" role="dialog" aria-modal="true" aria-labelledby="trader-drawer-title">
      <header className="trader-drawer-header">
        <div className="trader-drawer-heading">
          <span className="trader-drawer-avatar">{trader.profilePicture ? <img src={trader.profilePicture} alt="" /> : trader.initials}</span>
          <div className="trader-drawer-name">
            <h2 id="trader-drawer-title">{trader.name}</h2>
            <p>{trader.country} <span aria-hidden="true">·</span> {trader.account}</p>
          </div>
        </div>
        <button className="trader-drawer-close" type="button" aria-label="Close trader profile" autoFocus onClick={onClose}>×</button>
      </header>
      <div className="trader-drawer-content">
        <div className="trader-drawer-status-row">
          <span className={`trader-drawer-verification ${isDemo ? "is-demo" : ""}`}><i />{isDemo ? "DEMO · Not provider verified" : "Provider verified · Real account"}</span>
          <span className="trader-drawer-rank">#{demo?.demo.position ?? rank} {isDemo ? "DEMO rank" : "rank"}</span>
        </div>
        <div className="trader-drawer-account-line"><span>{isDemo ? "DEMO account" : "Real account"}</span><b>{trader.platform} · Forex</b></div>

        <section className="trader-drawer-section">
          <div className="trader-drawer-section-heading"><div><span className="trader-drawer-kicker">Performance</span><h3>Trading statistics</h3></div><span className="trader-drawer-period">{demo?.demo.tradingPeriod ?? "Latest available"}</span></div>
          <div className="trader-drawer-stat-grid">
            <div><small>Account balance</small><b>{trader.balance == null ? "Private" : `${trader.balance.toLocaleString()} ${trader.currency ?? "USD"}`}</b></div>
            <div><small>Total profit / loss</small><b className={(trader.pnl ?? 0) >= 0 ? "drawer-positive" : "drawer-negative"}>{trader.pnl == null ? "—" : drawerMoney(trader.pnl, trader.currency)}</b></div>
            <div><small>Total ROI</small><b className={trader.roi >= 0 ? "drawer-positive" : "drawer-negative"}>{trader.roi.toFixed(2)}%</b></div>
            <div><small>Win rate</small><b>{trader.winRate == null ? "—" : `${trader.winRate.toFixed(1)}%`}</b></div>
            <div><small>Maximum drawdown</small><b>{trader.drawdown == null ? "—" : `${trader.drawdown.toFixed(1)}%`}</b></div>
            <div><small>Total trades</small><b>{demo ? demo.demo.totalTrades.toLocaleString() : "Not provided"}</b></div>
          </div>
        </section>

        {demo ? <>
          <section className="trader-drawer-section">
            <div className="trader-drawer-section-heading">
              <div><span className="trader-drawer-kicker">Account balance</span><h3>Trading performance</h3></div>
              <div className="trader-drawer-ranges">{([3, 6, 12] as const).map((months) => <button key={months} type="button" className={range === months ? "active" : ""} aria-pressed={range === months} onClick={() => { setRange(months); setHoveredMonth(""); }}>{months}M</button>)}</div>
            </div>
            <div className="trader-drawer-chart-card">
              <div className="trader-drawer-chart-highlight"><span>{activePoint?.month ?? "Latest"}</span><b>{activePoint ? `${activePoint.balance.toLocaleString()} ${trader.currency ?? "USD"}` : "—"}</b></div>
              <svg className="trader-drawer-line-chart" viewBox="0 0 360 150" role="img" aria-label={`${trader.name} demo account balance over ${range} months`}>
                <defs><linearGradient id={`drawer-gradient-${trader.id}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#5de6ff" stopOpacity=".3" /><stop offset="100%" stopColor="#6d4aff" stopOpacity="0" /></linearGradient></defs>
                {[30, 71, 112].map((y) => <line key={y} x1="24" x2="336" y1={y} y2={y} className="trader-drawer-gridline" />)}
                <path d={areaPath} fill={`url(#drawer-gradient-${trader.id})`} />
                <path d={linePath} className="trader-drawer-line" />
                {chartPoints.map((point) => <g key={point.month} onMouseEnter={() => setHoveredMonth(point.month)} onFocus={() => setHoveredMonth(point.month)} tabIndex={0} aria-label={`${point.month}: ${point.balance.toLocaleString()} ${trader.currency ?? "USD"}`}>
                  <circle cx={point.x} cy={point.y} r={hoveredMonth === point.month || (!hoveredMonth && point.month === chartPoints[chartPoints.length - 1]?.month) ? 5 : 3.5} className="trader-drawer-point" />
                </g>)}
                {chartPoints.map((point) => <text key={`label-${point.month}`} x={point.x} y="143" textAnchor="middle" className="trader-drawer-axis-label">{point.month.slice(0, 3)}</text>)}
              </svg>
              <p className="trader-drawer-chart-caption">Illustrative DEMO account growth · hover over a point for the balance</p>
            </div>
          </section>

          <section className="trader-drawer-section">
            <div className="trader-drawer-section-heading"><div><span className="trader-drawer-kicker">Trade outcomes</span><h3>Win / loss statistics</h3></div><b className="trader-drawer-win-rate">{winRate.toFixed(1)}% win</b></div>
            <div className="trader-drawer-outcome-bar" role="img" aria-label={`${wins?.toLocaleString()} wins and ${losses?.toLocaleString()} losses`}><span style={{ width: `${winRate}%` }} /><i /></div>
            <div className="trader-drawer-outcome-legend"><span><i className="win-dot" />{wins?.toLocaleString()} wins</span><span><i className="loss-dot" />{losses?.toLocaleString()} losses</span></div>
          </section>

          <section className="trader-drawer-section">
            <div className="trader-drawer-section-heading"><div><span className="trader-drawer-kicker">Monthly profit / loss</span><h3>Recent performance</h3></div></div>
            <div className="trader-drawer-monthly-chart">
              {monthlySummary.map((point) => <button key={point.month} type="button" className={selectedMonthlyPoint?.month === point.month ? "selected" : ""} aria-label={`${point.month}: ${drawerMoney(point.pnl, trader.currency)}`} onClick={() => setSelectedMonth(point.month)}>
                <span className="trader-drawer-bar-track"><i className={point.pnl < 0 ? "negative" : ""} style={{ height: `${Math.max(7, Math.abs(point.pnl) / monthlyMax * 100)}%` }} /></span>
                <small>{point.month}</small>
              </button>)}
            </div>
            <p className="trader-drawer-selected-month">{selectedMonthlyPoint?.month ?? "Monthly result"} <b>{selectedMonthlyPoint ? drawerMoney(selectedMonthlyPoint.pnl, trader.currency) : "—"}</b></p>
            <div className="trader-drawer-month-summary">{monthlySummary.map((point) => <div key={`summary-${point.month}`}><small>{point.month}</small><b className={point.pnl < 0 ? "drawer-negative" : "drawer-positive"}>{drawerMoney(point.pnl, trader.currency)}</b></div>)}</div>
          </section>

          <section className="trader-drawer-section">
            <div className="trader-drawer-section-heading"><div><span className="trader-drawer-kicker">Recent activity</span><h3>Trading history</h3></div><span className="trader-drawer-history-period">{demo.demo.tradingPeriod}</span></div>
            <div className="trader-drawer-trade-list">{recentTrades.map((trade) => <div className="trader-drawer-trade" key={`${trade.date}-${trade.symbol}`}>
              <span className="trader-drawer-trade-icon">{trade.won ? "↗" : "↘"}</span>
              <span className="trader-drawer-trade-main"><b>{trade.symbol}</b><small>{trade.side} · {trade.date}</small></span>
              <b className={trade.pnl >= 0 ? "drawer-positive" : "drawer-negative"}>{drawerMoney(trade.pnl, trader.currency)}</b>
            </div>)}</div>
            <p className="trader-drawer-disclaimer">Illustrative sample activity only. This DEMO history is not broker-verified.</p>
          </section>
        </> : <section className="trader-drawer-section trader-drawer-unavailable">
          <span className="trader-drawer-kicker">Performance history</span>
          <h3>History not available</h3>
          <p>Historical chart and trade-level data are not included in the public leaderboard feed for this provider-verified account.</p>
        </section>}
        {isOwner && <button className="trader-drawer-manage" type="button" onClick={onManageProfile}>Manage your profile</button>}
      </div>
    </aside>
  </div>;
}

function TraderProfileModal({
  trader,
  ownerProfile,
  accessToken,
  onClose,
  onUpdated,
  onDeleted
}: {
  trader: Trader | DemoLeaderboardTrader | null;
  ownerProfile: OwnerTraderProfile | null;
  accessToken: string;
  onClose: () => void;
  onUpdated: (profile: OwnerTraderProfile) => void;
  onDeleted: () => void;
}) {
  const demoDetails = trader ? demoLeaderboardTraders.find((demoTrader) => demoTrader.id === trader.id)?.demo : null;
  const isOwner = Boolean(!demoDetails && accessToken && ownerProfile && (!trader || ownerProfile.username.toLowerCase() === trader.username.toLowerCase()));
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ fullName: "", username: "", email: "", phone: "", country: "" });
  const [profilePicture, setProfilePicture] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function startEditing() {
    if (!isOwner || !ownerProfile) return;
    setForm({
      fullName: ownerProfile.fullName,
      username: ownerProfile.username,
      email: ownerProfile.email,
      phone: ownerProfile.phone,
      country: ownerProfile.country
    });
    setProfilePicture("");
    setError("");
    setEditing(true);
    setMenuOpen(false);
  }

  async function choosePicture(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 512 * 1024) {
      setError("Choose a JPEG, PNG, or WebP profile picture under 512 KB.");
      return;
    }
    try {
      setProfilePicture(await readProfilePicture(file));
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not read the selected profile picture.");
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/trader/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ ...form, ...(profilePicture ? { profilePicture } : {}) })
      });
      const result = await response.json() as { profile?: OwnerTraderProfile; error?: string };
      if (!response.ok || !result.profile) throw new Error(result.error ?? "Could not update your profile.");
      onUpdated(result.profile);
      setEditing(false);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteProfile() {
    if (!isOwner || !window.confirm("Delete your profile and all submitted trading information? This cannot be undone.")) return;
    setError("");
    setSaving(true);
    try {
      const response = await fetch("/api/trader/profile", {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error ?? "Could not delete your profile.");
      }
      onDeleted();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete your profile.");
      setSaving(false);
    }
  }

  const displayName = trader?.name ?? ownerProfile?.fullName ?? "Trader profile";
  const displayPicture = trader?.profilePicture ?? ownerProfile?.profilePicture;
  const initials = trader?.initials ?? displayName.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
  const displayCountry = trader?.country ?? ownerProfile?.country ?? "";

  return <div className="profile-modal-backdrop" onMouseDown={onClose}>
    <section className="profile-modal" role="dialog" aria-modal="true" aria-labelledby="trader-profile-title" onMouseDown={(event) => event.stopPropagation()}>
      <div className="profile-modal-heading">
        <div className="profile-modal-person">
          <span className="avatar">{displayPicture ? <img src={displayPicture} alt="" /> : initials}</span>
          <div><h2 id="trader-profile-title">{displayName} {demoDetails && <span className="demo-label">DEMO</span>}</h2><p>{displayCountry}</p></div>
        </div>
        <div className="profile-modal-actions">
          {isOwner && <div className="profile-menu-wrap">
            <button className="profile-menu-button" type="button" aria-label="Profile options" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}>⋮</button>
            {menuOpen && <div className="profile-menu">
              <button type="button" onClick={startEditing}>Update Information</button>
              <button type="button" onClick={() => { setMenuOpen(false); void deleteProfile(); }}>Delete Information</button>
            </div>}
          </div>}
          <button className="profile-close-button" type="button" aria-label="Close profile" onClick={onClose}>×</button>
        </div>
      </div>
      {editing ? <form className="profile-edit-form" onSubmit={(event) => void saveProfile(event)}>
        <label>Full name<input required minLength={2} maxLength={100} value={form.fullName} onChange={(event) => setForm((current) => ({ ...current, fullName: event.target.value }))} /></label>
        <label>Username<input required minLength={3} maxLength={32} pattern="[a-zA-Z0-9._\x2D]+" value={form.username} onChange={(event) => setForm((current) => ({ ...current, username: event.target.value }))} /></label>
        <label>Email address<input type="email" required maxLength={254} value={form.email} onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))} /></label>
        <label>Phone number<input type="tel" required minLength={7} maxLength={24} value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} /></label>
        <label>Country<input required minLength={2} maxLength={56} value={form.country} onChange={(event) => setForm((current) => ({ ...current, country: event.target.value }))} /></label>
        <label>Profile picture<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void choosePicture(event)} /><small>Optional · JPEG, PNG, or WebP · maximum 512 KB</small></label>
        {profilePicture && <img className="profile-picture-preview" src={profilePicture} alt="New profile picture preview" />}
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="profile-edit-actions"><button className="button button-light" type="button" disabled={saving} onClick={() => setEditing(false)}>Cancel</button><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</button></div>
      </form> : <>
        {trader && <div className="profile-metrics">
          <div><small>Trading account</small><b>{trader.account}</b></div>
          <div><small>Platform</small><b>{trader.platform}</b></div>
          <div><small>ROI</small><b>{trader.roi.toFixed(2)}%</b></div>
          <div><small>Total PNL</small><b>{trader.pnl == null ? "—" : `${trader.pnl.toLocaleString()} ${trader.currency ?? ""}`}</b></div>
          <div><small>Observed max drawdown</small><b>{trader.drawdown == null ? "—" : `${trader.drawdown.toFixed(2)}%`}</b></div>
          <div><small>Win rate</small><b>{trader.winRate == null ? "—" : `${trader.winRate.toFixed(2)}%`}</b></div>
          {demoDetails && <>
            <div><small>Account balance</small><b>{trader.balance?.toLocaleString()} {trader.currency}</b></div>
            <div><small>Demo ranking position</small><b>#{demoDetails.position} of {demoLeaderboardTraders.length}</b></div>
            <div><small>Total trades</small><b>{demoDetails.totalTrades.toLocaleString()}</b></div>
            <div><small>Trading period</small><b>{demoDetails.tradingPeriod}</b></div>
          </>}
        </div>}
        {isOwner && ownerProfile && <div className="profile-owner-details"><h3>Your submitted information</h3><p><span>Full name</span><b>{ownerProfile.fullName}</b></p><p><span>Email</span><b>{ownerProfile.email}</b></p><p><span>Phone</span><b>{ownerProfile.phone}</b></p></div>}
        {error && <p className="form-error" role="alert">{error}</p>}
      </>}
    </section>
  </div>;
}

function Register() {
  const { data: metaApiStatus } = useApi<{ configured: boolean; status: string; message: string }>("/api/metaapi/status");
  const [step, setStep] = useState(1);
  const [showBalance, setShowBalance] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [profilePicture, setProfilePicture] = useState("");
  const [formError, setFormError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [profile, setProfile] = useState<RegistrationProfile | null>(null);
  const [accountDetails, setAccountDetails] = useState<RegistrationAccount | null>(null);
  const [registrationError, setRegistrationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registeredId, setRegisteredId] = useState("");
  const [emailConfirmationRequired, setEmailConfirmationRequired] = useState(false);
  const [investorPassword, setInvestorPassword] = useState("");
  const [connectOnRegistration, setConnectOnRegistration] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState("");

  async function chooseProfilePicture(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      setProfilePicture("");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 512 * 1024) {
      setProfilePicture("");
      setFormError("Choose a JPEG, PNG, or WebP profile picture under 512 KB.");
      return;
    }
    try {
      setProfilePicture(await readProfilePicture(file));
      setFormError("");
    } catch (error) {
      setProfilePicture("");
      setFormError(error instanceof Error ? error.message : "Could not read the selected profile picture.");
    }
  }

  function continueProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profilePicture) {
      setFormError("Upload a profile picture to continue.");
      return;
    }
    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }
    setFormError("");
    const formData = new FormData(event.currentTarget);
    setProfile({
      fullName: String(formData.get("fullName") ?? ""),
      username: String(formData.get("username") ?? ""),
      email: String(formData.get("email") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      country: String(formData.get("country") ?? ""),
      profilePicture
    });
    setStep(2);
  }

  function continueAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    setConnectOnRegistration(submitter instanceof HTMLButtonElement && submitter.value === "connect");
    const visibleBalance = formData.get("showBalance") === "on";
    const platform = formData.get("platform") === "MT4" ? "MT4" : "MT5";
    setAccountDetails({
      type: "forex",
      platform,
      brokerName: String(formData.get("brokerName") ?? ""),
      server: String(formData.get("server") ?? ""),
      accountNumber: String(formData.get("accountNumber") ?? ""),
      showBalance: visibleBalance
    });
    setRegistrationError("");
    setStep(3);
  }

  async function finishRegistration() {
    if (!profile) {
      setRegistrationError("Complete your profile before saving.");
      return;
    }
    setIsSubmitting(true);
    setRegistrationError("");
    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...profile,
          password,
          consent: true,
          ...(accountDetails ? {
            account: connectOnRegistration && investorPassword && metaApiStatus?.configured
              ? { ...accountDetails, investorPassword }
              : accountDetails
          } : {})
        })
      });
      const result = await response.json() as Record<string, unknown>;
      if (!response.ok) {
        const error = typeof result.error === "string" ? result.error : "Registration could not be completed.";
        const details = registrationIssuesMessage(result.issues);
        throw new Error(details ? `${error} ${details}` : error);
      }
      if (typeof result.id !== "string") {
        throw new Error("The server returned an invalid registration response.");
      }
      setRegisteredId(result.id);
      setEmailConfirmationRequired(result.emailConfirmationRequired === true);
      setConnectionStatus(typeof result.connectionStatus === "string" ? result.connectionStatus : "not_connected");
      if (typeof result.accessToken === "string") sessionStorage.setItem("traderAccessToken", result.accessToken);
      if (typeof result.refreshToken === "string") sessionStorage.setItem("traderRefreshToken", result.refreshToken);
      setPassword("");
      setConfirmPassword("");
      setInvestorPassword("");
      setSubmitted(true);
    } catch (error) {
      setRegistrationError(error instanceof Error ? error.message : "Registration could not be completed.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return <main className="register-page">
    <div className="register-heading"><div><p className="eyebrow">Trader onboarding · Profile setup</p><h1>Create your trader profile</h1><p>Set up your profile now and connect provider-verified performance when you have a Real account.</p></div><Link className="text-link" to="/">← Back to rankings</Link></div>
    <div className="registration-layout">
      <section className="panel registration-panel">
        <div className="registration-steps" aria-label="Registration steps">
          {[["1", "Profile"], ["2", "Trading account"], ["3", "Review"]].map(([number, label], index) => <div className={`registration-step ${step === index + 1 ? "current" : ""} ${step > index + 1 ? "complete" : ""}`} key={number}><span>{step > index + 1 ? "✓" : number}</span>{label}</div>)}
        </div>
        {submitted ? <div className="registration-result" role="status"><span className="result-icon"><Icon>{connectionStatus === "connecting" ? "sync" : "check_circle"}</Icon></span><h2>Registration received</h2><p>Your profile is saved. {emailConfirmationRequired ? "Check your email to confirm your address. " : ""}{accountDetails ? <>Account connection status: <b>{connectionStatusLabel(connectionStatus)}</b>. Registration was not blocked by connection availability.</> : "No trading account or trading statistics were created. Connect a Verified Real account later to appear in rankings."} Keep your registration reference: <code>{registeredId}</code>.</p><Link className="button button-primary" to="/dashboard">Trading account settings</Link></div> : <>
          <form className="registration-form registration-section" onSubmit={continueProfile} onChange={() => { if (step > 1) setStep(1); }}>
            <div className="form-section-title"><span>01</span><div><h2>Your public profile</h2><p>These details identify your trader profile.</p></div></div>
            <div className="form-grid">
              <label>Full name<input name="fullName" autoComplete="name" defaultValue={profile?.fullName ?? ""} required minLength={2} maxLength={100} placeholder="Your full name" /></label>
              <label>Username<input name="username" autoComplete="username" defaultValue={profile?.username ?? ""} required minLength={3} maxLength={32} pattern="[a-zA-Z0-9._\x2D]+" title="Use 3–32 letters, numbers, dots, underscores, or hyphens." placeholder="Choose a unique username" /></label>
              <label>Email address<input name="email" type="email" autoComplete="email" defaultValue={profile?.email ?? ""} required maxLength={254} placeholder="you@example.com" /></label>
              <label>Phone number<input name="phone" type="tel" autoComplete="tel" defaultValue={profile?.phone ?? ""} required minLength={7} maxLength={24} pattern="(?=.*[0-9])[+]?[0-9() -]{7,24}" title="Enter a valid phone number containing at least one digit." placeholder="+252 63 000 0000" /></label>
              <label>Country<input name="country" autoComplete="country-name" defaultValue={profile?.country ?? ""} required minLength={2} maxLength={56} placeholder="e.g. Somalia" /></label>
              <label>Profile picture<input name="profilePicture" type="file" accept="image/jpeg,image/png,image/webp" required={!profilePicture} onChange={chooseProfilePicture} /><small>JPEG, PNG, or WebP · maximum 512 KB</small>{profilePicture && <img className="profile-picture-preview" src={profilePicture} alt="Profile picture preview" />}</label>
              <label>Create website password<PasswordInput name="password" autoComplete="new-password" minLength={10} maxLength={128} required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 10 characters" /></label>
              <label>Confirm password<PasswordInput name="confirmPassword" autoComplete="new-password" minLength={10} required value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" /></label>
            </div>
            {formError && <p className="form-error" role="alert">{formError}</p>}
            <label className="consent-row"><input type="checkbox" required /> I consent to saving my profile and selected account details in MongoDB.</label>
            <div className="form-actions"><span>Next: account details</span><button className="button button-primary" type="submit">Continue <Icon>arrow_forward</Icon></button></div>
          </form>
          <form className="registration-form registration-section" onSubmit={continueAccount} onChange={() => { if (step > 2) setStep(2); }}>
            <div className="form-section-title"><span>02</span><div><h2>Trading account information</h2><p>Enter your MT4/MT5 account details, or skip this step until you have a Real account. Account type is determined by the broker, never selected here.</p></div></div>
            <div className="form-grid">
              <label>Trading platform<select name="platform" defaultValue={accountDetails?.platform ?? "MT5"}><option>MT4</option><option>MT5</option></select></label>
              <label>Broker name<input name="brokerName" list="broker-options" defaultValue={accountDetails?.brokerName ?? ""} required minLength={2} maxLength={80} placeholder="e.g. Exness, IC Markets" /><datalist id="broker-options"><option value="Exness" /><option value="IC Markets" /><option value="Pepperstone" /><option value="XM" /><option value="FXTM" /></datalist></label>
              <label>Account Login ID<input name="accountNumber" defaultValue={accountDetails?.accountNumber ?? ""} required inputMode="numeric" pattern="[0-9]{4,20}" placeholder="4–20 digits" /></label>
              <label>Broker server<input name="server" defaultValue={accountDetails?.server ?? ""} required minLength={2} maxLength={120} placeholder="Exact server name" /></label>
              <label className="full-span">Investor Password (Optional – Read-Only Access)<PasswordInput name="investorPassword" autoComplete="off" maxLength={256} value={investorPassword} onChange={(event) => setInvestorPassword(event.target.value)} aria-describedby="investor-password-help" /><small id="investor-password-help">Enter your MT4/MT5 Investor Password to securely connect your trading account and retrieve its available balance, equity, trading history, and performance statistics. This access is intended for read-only monitoring and does not authorize trading or withdrawals.</small></label>
              <div className={`secure-connect full-span ${metaApiStatus && !metaApiStatus.configured ? "integration-unavailable" : ""}`} aria-live="polite"><Icon>{metaApiStatus?.configured ? "verified_user" : "info"}</Icon><div><b>{metaApiStatus ? metaApiStatus.configured ? "MetaApi integration configured" : "Integration Not Configured" : "Checking MetaApi integration status…"}</b><p>{metaApiStatus?.message ?? "Checking MetaApi integration status…"}</p></div></div>
            </div>
            <label className="toggle-row"><input name="showBalance" type="checkbox" checked={accountDetails?.showBalance ?? showBalance} onChange={(event) => { setShowBalance(event.target.checked); if (accountDetails) setAccountDetails({ ...accountDetails, showBalance: event.target.checked }); }} /><span><b>Show balance publicly</b><small>When off, the public profile shows performance percentages only.</small></span><span className={`toggle ${(accountDetails?.showBalance ?? showBalance) ? "on" : ""}`} aria-hidden="true"><i /></span></label>
            {registrationError && <p className="form-error" role="alert">{registrationError}</p>}
            <div className="form-actions"><span>Next: review and finish</span><button className="button button-primary" type="submit" name="connectionIntent" value="connect">Connect Trading Account <Icon>link</Icon></button><button className="button button-light" type="submit" name="connectionIntent" value="later">Connect Later <Icon>arrow_forward</Icon></button><button className="text-link" type="button" onClick={() => { setAccountDetails(null); setConnectOnRegistration(false); setInvestorPassword(""); setRegistrationError(""); setStep(3); }}>I don't have a real account yet</button></div>
          </form>
          <div className="registration-form registration-section">
            <div className="form-section-title"><span>03</span><div><h2>Review &amp; finish</h2><p>Review the profile and account details before saving.</p></div></div>
            <div className="review-list"><p><Icon>check_circle</Icon> Your trader profile will be saved in MongoDB.</p>{accountDetails && <p><Icon>check_circle</Icon> Your MT4/MT5 account metadata will be saved; only verified Real accounts can be ranked.</p>}<p><Icon>lock</Icon> Your website password is stored only as a salted scrypt hash.</p>{accountDetails && <p><Icon>lock</Icon> The Investor Password is encrypted with AES-256-GCM in the backend and sent to MetaApi only when you choose Connect Trading Account. It is never returned to the browser and is removed when you disconnect.</p>}</div>
            <div className="secure-connect"><Icon>{connectOnRegistration && investorPassword && metaApiStatus?.configured ? "sync" : "info"}</Icon><div><b>{!accountDetails ? "Profile-only test registration" : connectOnRegistration && investorPassword && metaApiStatus?.configured ? "MetaApi will connect after registration" : "You can connect later"}</b><p>{!accountDetails ? "No trading account, performance metrics, or leaderboard entry will be created. Add a real MT4/MT5 account from your dashboard when available." : connectOnRegistration && investorPassword && metaApiStatus?.configured ? "Registration completes independently; connection status will be reported separately." : metaApiStatus?.message ?? "You can finish registration without connecting a trading account."}</p></div></div>
            <div className="secure-connect"><Icon>badge</Icon><div><b>Awards identity review</b><p>Government ID and payout certificates are not uploaded here. A verified, access-controlled review flow must be in place before collecting identity documents.</p></div></div>
            {registrationError && <p className="form-error" role="alert">{registrationError}</p>}
            <div className="form-actions"><span>Final step: create your account</span><button className="button button-primary" disabled={isSubmitting || step < 3} onClick={finishRegistration} type="button">{isSubmitting ? "Saving…" : "Create account"} <Icon>check</Icon></button></div>
          </div>
        </>}
      </section>
      <aside className="registration-aside"><div className="aside-icon"><Icon>shield_lock</Icon></div><h2>Your account security comes first</h2><p>We only show audited rankings. Never share your main trading password or enable API trading/withdrawal permissions.</p><ul><li><Icon>check</Icon> Website passwords are salted and hashed</li><li><Icon>check</Icon> Optional balance privacy</li><li><Icon>lock</Icon> Broker secrets and ID documents are not collected</li></ul><div className="aside-note">Keep MongoDB and token secrets on the server only.</div></aside>
    </div>
  </main>;
}

function TraderDashboard() {
  type Account = {
    id: string;
    platform: string | null;
    broker_name: string | null;
    server_name: string | null;
    account_number: string | null;
    account_currency: string | null;
    connection_status: string;
    connection_message: string | null;
    verified_account_type: string | null;
    ownership_verified: boolean | null;
    has_connection: boolean;
    balance: number | null;
    equity: number | null;
    total_pnl: number | null;
    total_trades: number | null;
    roi: number | null;
    win_rate: number | null;
    profit_factor: number | null;
    maximum_drawdown: number | null;
    show_balance: boolean;
    last_successful_sync_at: string | null;
  };
  const [accessToken, setAccessToken] = useState(() => sessionStorage.getItem("traderAccessToken") ?? "");
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [traderProfile, setTraderProfile] = useState<OwnerTraderProfile | null>(null);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [identity, setIdentity] = useState("");
  const [websitePassword, setWebsitePassword] = useState("");
  const [investorPassword, setInvestorPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [busyAccount, setBusyAccount] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadId, setReloadId] = useState(0);
  const { data: providerStatus } = useApi<{ configured: boolean; message: string }>("/api/metaapi/status");

  useEffect(() => {
    if (!accessToken) {
      setAccounts([]);
      return;
    }
    let active = true;
    let timer: number | undefined;
    async function loadAccounts() {
      setLoading(true);
      try {
        const response = await fetch("/api/trader/accounts", {
          credentials: "include",
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        if (response.status === 401) {
          sessionStorage.removeItem("traderAccessToken");
          sessionStorage.removeItem("traderRefreshToken");
          if (active) setAccessToken("");
          return;
        }
        const result = await response.json() as { accounts?: Account[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load trading accounts.");
        if (active) {
          setError("");
          const nextAccounts = result.accounts ?? [];
          setAccounts(nextAccounts);
          if (nextAccounts.some((account) => account.connection_status === "connecting")) {
            timer = window.setTimeout(loadAccounts, 3000);
          }
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load trading accounts.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadAccounts();
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [accessToken, reloadId]);

  useEffect(() => {
    if (!accessToken) {
      setTraderProfile(null);
      return;
    }
    let active = true;
    fetch("/api/trader/profile", { headers: { Authorization: `Bearer ${accessToken}` } })
      .then(async (response) => {
        const result = await response.json() as { profile?: OwnerTraderProfile; error?: string };
        if (!response.ok || !result.profile) throw new Error(result.error ?? "Could not load your trader profile.");
        if (active) setTraderProfile(result.profile);
      })
      .catch((cause) => {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load your trader profile.");
      });
    return () => { active = false; };
  }, [accessToken]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    try {
      const response = await fetch("/api/trader/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identity, password: websitePassword })
      });
      const result = await response.json() as { accessToken?: string; refreshToken?: string; error?: string };
      if (!response.ok || !result.accessToken) throw new Error(result.error ?? "Sign-in failed.");
      sessionStorage.setItem("traderAccessToken", result.accessToken);
      if (result.refreshToken) sessionStorage.setItem("traderRefreshToken", result.refreshToken);
      setWebsitePassword("");
      setAccessToken(result.accessToken);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign-in failed.");
    }
  }

  async function accountAction(accountId: string, action: "connect" | "refresh" | "disconnect") {
    if (action === "disconnect" && !window.confirm("Disconnect this trading account and remove its MetaApi connection?")) return;
    setError("");
    setNotice("");
    setBusyAccount(accountId);
    try {
      const response = await fetch(`/api/trader/accounts/${encodeURIComponent(accountId)}/${action}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: action === "connect" ? JSON.stringify({ investorPassword }) : undefined
      });
      const result = await response.json() as { status?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Account action failed.");
      setNotice(result.status ? `Account status: ${result.status.replace(/_/g, " ")}.` : "Account updated.");
      setInvestorPassword("");
      setReloadId((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Account action failed.");
    } finally {
      setBusyAccount("");
    }
  }

  async function updateBalancePrivacy(accountId: string, showBalance: boolean) {
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/trader/accounts/${encodeURIComponent(accountId)}/privacy`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({ showBalance })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update balance privacy.");
      setNotice(showBalance ? "Your account balance is now public." : "Your account balance is now hidden.");
      setReloadId((current) => current + 1);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update balance privacy.");
    }
  }

  function signOut() {
    sessionStorage.removeItem("traderAccessToken");
    sessionStorage.removeItem("traderRefreshToken");
    setTraderProfile(null);
    setShowProfileModal(false);
    setAccessToken("");
  }

  const statusLabel = connectionStatusLabel;
  const canDisconnect = (account: Account) => account.has_connection && !["connecting", "disconnected"].includes(account.connection_status);
  const canRefresh = (account: Account) => providerStatus?.configured && account.has_connection &&
    ["connected", "verified_real", "demo_account", "contest_account", "pending_verification"].includes(account.connection_status);
  const formatMoney = (value: number | null, currency: string | null) => value === null ? "—" : `${value.toLocaleString()} ${currency ?? ""}`.trim();

  return <main className="portal-page">
    <div className="welcome-row"><div><div className="eyebrow">Trading account dashboard</div><h1>Your accounts</h1><p className="subtle">MetaApi investor-mode confirmation is required before an account can be ranked.</p></div>{accessToken && <div className="top-actions"><button className="button button-light" disabled={!traderProfile} onClick={() => setShowProfileModal(true)}>Manage profile</button><button className="button button-light" onClick={signOut}><Icon>logout</Icon> Sign out</button></div>}</div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {!accessToken ? <section className="panel admin-login-panel">
      <div className="form-section-title"><span><Icon>lock</Icon></span><div><h2>Trader sign-in</h2><p>Sign in to manage your own trading accounts.</p></div></div>
      <form className="admin-login-form" onSubmit={signIn}>
        <label>Email address or username<input autoComplete="username" required value={identity} onChange={(event) => setIdentity(event.target.value)} /></label>
        <label>Website password<PasswordInput autoComplete="current-password" required value={websitePassword} onChange={(event) => setWebsitePassword(event.target.value)} /></label>
        <button className="button button-primary" type="submit">Sign in</button>
      </form>
    </section> : loading && !accounts.length ? <div className="notice">Loading trading accounts…</div> : accounts.length ? accounts.map((account) => {
      const summary: Array<[string, string]> = [
        ["Account Type", account.verified_account_type ?? (account.connection_status === "demo_account" ? "DEMO" : account.connection_status === "contest_account" ? "CONTEST" : "Pending Verification")],
        ["Balance", formatMoney(account.balance, account.account_currency)],
        ["Equity", formatMoney(account.equity, account.account_currency)],
        ["Total PNL", formatMoney(account.total_pnl, account.account_currency)],
        ["ROI", account.roi === null ? "—" : `${account.roi.toFixed(2)}%`],
        ["Win Rate", account.win_rate === null ? "—" : `${account.win_rate.toFixed(2)}%`],
        ["Total Trades", account.total_trades == null ? "—" : account.total_trades.toLocaleString()],
        ["Profit Factor", account.profit_factor === null ? "—" : account.profit_factor.toFixed(2)],
        ["Observed Maximum Drawdown", account.maximum_drawdown === null ? "—" : `${account.maximum_drawdown.toFixed(2)}%`],
        ["Last Successful Synchronization", account.last_successful_sync_at ? new Date(account.last_successful_sync_at).toLocaleString() : "—"]
      ];
      return <section className="panel accounts-panel" id="accounts" key={account.id}>
        <div className="panel-heading">
          <div><h2>{account.broker_name ?? "Trading account"} · {account.platform ?? "MT4/MT5"}</h2><p>Login {account.account_number ?? "—"} · {account.server_name ?? "—"}</p></div>
          <span className={`status-tag ${["connection_failed", "demo_account", "contest_account"].includes(account.connection_status) ? "flagged" : ["pending_verification", "connecting"].includes(account.connection_status) ? "pending" : ""}`}>{statusLabel(account.connection_status)}</span>
        </div>
        <div className="account-summary-grid">{summary.map(([label, value]) => <div key={label}><small>{label}</small><b>{value}</b></div>)}</div>
        <div className="account-settings">
          <label className="balance-privacy"><input type="checkbox" checked={account.show_balance} onChange={(event) => void updateBalancePrivacy(account.id, event.target.checked)} /><span>Show balance publicly</span></label>
          {account.connection_message && <p className="form-error" role="status">{account.connection_message}</p>}
          {account.connection_status === "pending_verification" && account.ownership_verified !== true && <p className="secure-connect"><Icon>info</Icon><span>{account.ownership_verified === false ? "The provider account holder name could not be matched to your profile." : "Account ownership has not been verified."} This account remains Pending Verification and is excluded from rankings. Contact support if your broker's name format differs.</span></p>}
          {account.connection_status === "pending_verification" && account.ownership_verified === true && !account.verified_account_type && <p className="secure-connect"><Icon>info</Icon><span>MetaApi did not provide an authoritative account mode. This account remains Pending Verification and is excluded from rankings.</span></p>}
          <label>Investor Password (Optional – Read-Only Access)
            <PasswordInput autoComplete="off" maxLength={256} value={investorPassword} onChange={(event) => setInvestorPassword(event.target.value)} />
            <small>Enter your MT4/MT5 Investor Password to securely connect your trading account and retrieve its available balance, equity, trading history, and performance statistics. This access is intended for read-only monitoring and does not authorize trading or withdrawals.</small>
          </label>
          {providerStatus && !providerStatus.configured && <div className="secure-connect integration-unavailable"><Icon>info</Icon><div><b>Integration Not Configured</b><p>{providerStatus.message}</p></div></div>}
          {!account.has_connection && <p className="subtle">Investor credentials are encrypted by the backend before storage or transfer to MetaApi. Disconnecting removes the provider account and the encrypted local copy.</p>}
          <div className="account-actions">
            <button className="button button-primary" disabled={!providerStatus?.configured || busyAccount === account.id || account.connection_status === "connecting" || !investorPassword} onClick={() => accountAction(account.id, "connect")}><Icon>link</Icon> {account.has_connection ? "Replace Credentials" : "Connect Trading Account"}</button>
            <button className="button button-light" disabled={busyAccount === account.id || !canRefresh(account)} onClick={() => accountAction(account.id, "refresh")}><Icon>sync</Icon> Refresh Account Data</button>
            <button className="button button-light" disabled={busyAccount === account.id || !canDisconnect(account)} onClick={() => accountAction(account.id, "disconnect")}><Icon>link_off</Icon> Disconnect Account</button>
          </div>
          {busyAccount === account.id && <p className="subtle" role="status"><span className="loading-spinner" /> Connecting…</p>}
        </div>
        {canRefresh(account) && <OpenPositions accountId={account.id} accessToken={accessToken} />}
        {account.connection_status === "verified_real" && <TradingHistory accountId={account.id} accessToken={accessToken} />}
      </section>;
    }) : <section className="panel accounts-panel">
      <div className="panel-heading"><div><h2>No trading accounts connected</h2><p>Your profile is active, but there are no trading statistics or leaderboard entries until a Real account is verified.</p></div></div>
      <AddTradingAccount accessToken={accessToken} onCreated={() => setReloadId((current) => current + 1)} />
    </section>}
    {showProfileModal && traderProfile && <TraderProfileModal
      trader={null}
      ownerProfile={traderProfile}
      accessToken={accessToken}
      onClose={() => setShowProfileModal(false)}
      onUpdated={setTraderProfile}
      onDeleted={() => {
        signOut();
        setAccounts([]);
        setNotice("Your profile and submitted trading information were deleted.");
      }}
    />}
  </main>;
}

function AddTradingAccount({ accessToken, onCreated }: { accessToken: string; onCreated: () => void }) {
  const [investorPassword, setInvestorPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setSaving(true);
    const form = event.currentTarget;
    const fields = new FormData(form);
    try {
      const response = await fetch("/api/trader/accounts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`
        },
        body: JSON.stringify({
          type: "forex",
          platform: fields.get("platform"),
          brokerName: fields.get("brokerName"),
          server: fields.get("server"),
          accountNumber: fields.get("accountNumber"),
          showBalance: false,
          ...(investorPassword ? { investorPassword } : {})
        })
      });
      const result = await response.json() as { status?: string; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not save this trading account.");
      setInvestorPassword("");
      setNotice(result.status === "connecting"
        ? "Account saved. MetaApi is verifying the Real account; no ranking is shown until verification succeeds."
        : "Account details saved. No trading data is shown until a Real account is connected and verified.");
      form.reset();
      onCreated();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this trading account.");
    } finally {
      setSaving(false);
    }
  }

  return <form className="registration-form add-account-form" onSubmit={submit}>
    <div className="form-grid">
      <label>Trading platform<select name="platform" defaultValue="MT5"><option>MT4</option><option>MT5</option></select></label>
      <label>Broker name<input name="brokerName" required minLength={2} maxLength={80} placeholder="Broker name" /></label>
      <label>Account Login ID<input name="accountNumber" required inputMode="numeric" pattern="[0-9]{4,20}" placeholder="4–20 digits" /></label>
      <label>Broker server<input name="server" required minLength={2} maxLength={120} placeholder="Exact server name" /></label>
      <label className="full-span">Investor Password (Optional – Read-Only Access)
        <PasswordInput autoComplete="off" maxLength={256} value={investorPassword} onChange={(event) => setInvestorPassword(event.target.value)} />
        <small>Never enter a master password. Demo and unverified accounts are excluded from the leaderboard.</small>
      </label>
    </div>
    {error && <p className="form-error" role="alert">{error}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    <div className="form-actions"><span>Only provider-verified Real accounts qualify.</span><button className="button button-primary" type="submit" disabled={saving}>{saving ? "Saving…" : "Save account"} <Icon>save</Icon></button></div>
  </form>;
}

function OpenPositions({ accountId, accessToken }: { accountId: string; accessToken: string }) {
  type Position = {
    position_id: string;
    position_type: string;
    symbol: string;
    volume: number;
    opened_at: string;
    open_price: number;
    current_price: number | null;
    profit: number | null;
    swap: number | null;
  };
  const [positions, setPositions] = useState<Position[] | null>(null);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function togglePositions() {
    if (expanded) {
      setExpanded(false);
      return;
    }
    if (!positions) {
      setLoading(true);
      setError("");
      try {
        const response = await fetch(`/api/trader/accounts/${encodeURIComponent(accountId)}/positions`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        const result = await response.json() as { positions?: Position[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load open positions.");
        setPositions(result.positions ?? []);
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "Could not load open positions.");
      } finally {
        setLoading(false);
      }
    }
    setExpanded(true);
  }

  return <div className="open-positions">
    <button className="button button-light" onClick={togglePositions} disabled={loading}>
      <Icon>list_alt</Icon> {loading ? "Loading…" : expanded ? "Hide Open Positions" : "View Open Positions"}
    </button>
    {error && <p className="form-error" role="alert">{error}</p>}
    {expanded && positions && (positions.length ? <div className="table-scroll"><table className="admin-table"><thead><tr><th>Symbol</th><th>Side</th><th>Volume</th><th>Open Price</th><th>Current Price</th><th>Profit</th><th>Opened</th></tr></thead><tbody>{positions.map((position) => <tr key={position.position_id}><td>{position.symbol}</td><td>{position.position_type.replace(/^POSITION_TYPE_/, "")}</td><td>{position.volume}</td><td>{position.open_price}</td><td>{position.current_price ?? "—"}</td><td>{position.profit == null ? "—" : `${position.profit.toLocaleString()}${position.swap == null ? "" : ` · swap ${position.swap.toLocaleString()}`}`}</td><td>{new Date(position.opened_at).toLocaleString()}</td></tr>)}</tbody></table></div> : <p className="subtle">No open positions were returned for this account.</p>)}
  </div>;
}

function TradingHistory({ accountId, accessToken }: { accountId: string; accessToken: string }) {
  type HistoryEntry = {
    deal_time: string;
    deal_type: string;
    entry_type: string | null;
    symbol: string | null;
    volume: number | null;
    profit: number | null;
    commission: number | null;
    swap: number | null;
    fee: number | null;
  };
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadHistory() {
      try {
        const response = await fetch(`/api/trader/accounts/${encodeURIComponent(accountId)}/history`, {
          headers: { Authorization: `Bearer ${accessToken}` }
        });
        const result = await response.json() as { history?: HistoryEntry[]; error?: string };
        if (!response.ok) throw new Error(result.error ?? "Could not load trading history.");
        if (active) setHistory(result.history ?? []);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load trading history.");
      }
    }
    void loadHistory();
    return () => { active = false; };
  }, [accountId, accessToken]);

  return <section className="open-positions trading-history">
    <h3>Recent trading history</h3>
    {error && <p className="form-error" role="alert">{error}</p>}
    {history === null && !error ? <p className="subtle">Loading trading history…</p> : history?.length
      ? <div className="table-scroll"><table className="admin-table"><thead><tr><th>Time</th><th>Type</th><th>Symbol</th><th>Volume</th><th>Amount / P&amp;L</th></tr></thead><tbody>{history.map((entry, index) => {
        const components = [entry.profit, entry.commission, entry.swap, entry.fee];
        const amount = components.some((value) => value === null)
          ? null
          : components.reduce<number>((sum, value) => sum + (value ?? 0), 0);
        const dealType = entry.deal_type.replace(/^DEAL_TYPE_/, "").replace(/_/g, " ");
        return <tr key={`${entry.deal_time}-${entry.deal_type}-${index}`}><td>{new Date(entry.deal_time).toLocaleString()}</td><td>{dealType}{entry.entry_type ? ` · ${entry.entry_type.replace(/^DEAL_ENTRY_/, "")}` : ""}</td><td>{entry.symbol ?? "—"}</td><td>{entry.volume ?? "—"}</td><td>{amount === null ? "—" : amount.toLocaleString()}</td></tr>;
      })}</tbody></table></div>
      : <p className="subtle">No trading history was returned by the provider.</p>}
  </section>;
}

function Metric({ title, value, note, icon, green = false }: { title: string; value: string; note: string; icon: string; green?: boolean }) {
  return <div className="metric-card"><div className="metric-title">{title}<span className="metric-icon"><Icon>{icon}</Icon></span></div><b className={green ? "positive" : ""}>{value}</b><small>{note}</small></div>;
}

function MetricMini({ label, value }: { label: string; value: string | number }) {
  return <div><small>{label}</small><b>{value}</b></div>;
}

type AdminTrader = {
  id: string;
  username: string;
  name: string;
  country: string;
  email: string;
};

function AdminConsole({ theme, onToggleTheme }: { theme: ThemeMode; onToggleTheme: () => void }) {
  const navigate = useNavigate();
  const [reload, setReload] = useState(0);
  const { data, error } = useApi<{
    registeredTraders: number;
    verifiedTraders: number;
    pendingVerifications: number;
    flaggedAccounts: number;
    synchronizationEnabled: boolean;
    traders: AdminTrader[];
    demoEntries: DemoLeaderboardEntry[];
    accounts: Array<{ name: string; country: string; email: string; broker: string; id: string; type: string; roi: number | null; drawdown: number | null; audit: string; status: string }>;
  }>("/api/admin/overview", reload);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [logoutError, setLogoutError] = useState("");
  const [demoDeleteError, setDemoDeleteError] = useState("");
  const [deletingDemoId, setDeletingDemoId] = useState("");
  const [deletedDemoIds, setDeletedDemoIds] = useState<Record<string, boolean>>({});
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const matchesSearch = (...values: string[]) => !normalizedSearch || values.some((value) => value.toLocaleLowerCase().includes(normalizedSearch));
  const traders = (data?.traders ?? []).filter((trader) => matchesSearch(trader.name, trader.username, trader.email, trader.country));
  const accounts = (data?.accounts ?? []).filter((account) =>
    (filter === "All" || account.status === filter) &&
    matchesSearch(account.name, account.country, account.email, account.broker, account.id, account.type, account.status)
  );
  const demoEntries = (data?.demoEntries ?? []).filter((entry) => !deletedDemoIds[entry.id]);
  async function deleteDemoEntry(entryId: string) {
    setDemoDeleteError("");
    setDeletingDemoId(entryId);
    try {
      const response = await fetch(`/api/admin/leaderboard-demo/${encodeURIComponent(entryId)}`, {
        method: "DELETE",
        credentials: "include"
      });
      if (!response.ok) {
        const result = await response.json() as { error?: string };
        throw new Error(result.error ?? "Could not delete this demo profile.");
      }
      setDeletedDemoIds((current) => ({ ...current, [entryId]: true }));
    } catch (cause) {
      setDemoDeleteError(cause instanceof Error ? cause.message : "Could not delete this demo profile.");
    } finally {
      setDeletingDemoId("");
    }
  }
  async function logout() {
    setLogoutError("");
    try {
      const response = await fetch("/api/admin/logout", { method: "POST", credentials: "include" });
      if (!response.ok) {
        setLogoutError("Could not sign out. Please try again.");
        return;
      }
      navigate("/admin/login", { replace: true });
    } catch {
      setLogoutError("Could not reach the server. Please try again.");
    }
  }
  return <div className="admin-console-shell">
    <aside className="admin-sidebar">
      <Link className="admin-sidebar-brand" to="/admin"><BrandLogo /><span>Control<span>Center</span></span></Link>
      <div className="admin-sidebar-status"><span className="pulse-dot" />Admin overview</div>
      <nav className="admin-sidebar-nav" aria-label="Admin navigation">
        <span className="admin-nav-label">Control Center</span>
        <a className="admin-sidebar-link active" href="#admin-overview"><Icon>dashboard</Icon><span>Overview &amp; metrics</span></a>
        <a className="admin-sidebar-link" href="#registered-traders"><Icon>manage_accounts</Icon><span>Trader management</span></a>
        <a className="admin-sidebar-link" href="#verified-accounts"><Icon>monitoring</Icon><span>Account verification</span></a>
        <a className="admin-sidebar-link" href="#demo-profiles"><Icon>science</Icon><span>Demo profiles</span></a>
        <span className="admin-nav-label">Public platform</span>
        <Link className="admin-sidebar-link" to="/"><Icon>leaderboard</Icon><span>Public leaderboard</span></Link>
        <Link className="admin-sidebar-link" to="/register"><Icon>how_to_reg</Icon><span>Trader registration</span></Link>
      </nav>
      <div className="admin-sidebar-user">
        <span className="admin-user-avatar"><Icon>shield_person</Icon></span>
        <span><b>Admin console</b><small>Authenticated session</small></span>
        <button type="button" aria-label="Sign out" onClick={logout}><Icon>logout</Icon></button>
      </div>
    </aside>
    <div className="admin-workspace">
      <header className="admin-console-header">
        <div><b>Executive overview</b><span>Protected trader records · Provider-sourced data</span></div>
        <nav className="top-actions"><ThemeToggle theme={theme} onToggle={onToggleTheme} /><Link className="button button-light small" to="/">Public leaderboard <Icon>open_in_new</Icon></Link></nav>
      </header>
      <main className="portal-page admin-page admin-dashboard">
        {error && <LoadError message={error} />}
        {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
        <section className="admin-hero" id="admin-overview">
          <div>
            <span className="admin-hero-eyebrow"><Icon>shield</Icon> Administration · Live overview</span>
            <h1>Super Admin Control Center</h1>
            <p>Review provider-synchronized account status and manage platform settings. Registered trader profiles and leaderboard participation are protected from administrator deletion.</p>
          </div>
          <div className="admin-hero-actions">
            <span className={`admin-sync-status ${data?.synchronizationEnabled ? "configured" : ""}`}><span />{data ? data.synchronizationEnabled ? "Synchronization configured" : "Synchronization unavailable" : "Loading synchronization status"}</span>
            <button className="button button-primary" type="button" onClick={() => setReload((current) => current + 1)}><Icon>refresh</Icon> Refresh overview</button>
          </div>
        </section>
        <section className="admin-metric-grid" aria-label="Platform overview metrics">
          <Metric title="Registered traders" value={`${data?.registeredTraders ?? "—"}`} note="Registered profiles" icon="groups" />
          <Metric title="Verified Real traders" value={`${data?.verifiedTraders ?? "—"}`} note="Provider-confirmed" icon="verified_user" green />
          <Metric title="Pending verifications" value={`${data?.pendingVerifications ?? "—"}`} note="Awaiting provider status" icon="hourglass_top" />
          <Metric title="Connection failures" value={`${data?.flaggedAccounts ?? "—"}`} note="Provider-reported" icon="warning" />
          <Metric title="Connected accounts" value={`${data?.accounts.length ?? "—"}`} note="Accounts in overview" icon="hub" />
          <Metric title="Demo-only profiles" value={`${data?.demoEntries.length ?? "—"}`} note="Separate from rankings" icon="science" />
        </section>
        <nav className="admin-workspace-tabs" aria-label="Dashboard sections">
          <a className="active" href="#admin-overview"><Icon>dashboard</Icon>Overview</a>
          <a href="#registered-traders"><Icon>manage_accounts</Icon>Trader management</a>
          <a href="#verified-accounts"><Icon>verified_user</Icon>Account verification</a>
          <a href="#demo-profiles"><Icon>science</Icon>Demo samples</a>
        </nav>
        <div className="admin-dashboard-grid">
          <div className="admin-dashboard-primary">
            <section className="panel trader-moderation-panel admin-dashboard-panel" id="registered-traders">
              <div className="admin-panel-heading">
                <div><span className="admin-panel-icon"><Icon>groups</Icon></span><div><h2>Registered traders</h2><p>Profiles and leaderboard participation are protected from admin deletion.</p></div></div>
                <span className="admin-record-count">{data?.registeredTraders ?? "—"} total</span>
              </div>
              <div className="admin-table-tools">
                <label className="admin-search"><Icon>search</Icon><input aria-label="Search traders and accounts" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, username, email or account…" /></label>
                <span>{traders.length} shown</span>
              </div>
              <div className="table-scroll"><table className="admin-table"><thead><tr><th>Trader</th><th>Email</th><th>Country</th></tr></thead><tbody>{traders.map((trader) => <tr key={trader.id}><td><b>{trader.name}</b><small>@{trader.username}</small></td><td>{trader.email}</td><td>{trader.country}</td></tr>)}</tbody></table>{data && traders.length === 0 && <p className="notice">{data.traders.length ? "No traders match your search." : "No registered traders."}</p>}</div>
            </section>
            <section className="panel moderation-panel admin-dashboard-panel" id="verified-accounts">
              <div className="admin-panel-heading admin-accounts-heading">
                <div><span className="admin-panel-icon"><Icon>monitoring</Icon></span><div><h2>Accounts &amp; verification</h2><p>Provider-derived account status and synchronized metrics.</p></div></div>
                <div className="filter-tabs">{["All", "Verifying", "Connected", "Verified", "Rejected", "Connection Failed", "Connection Unavailable", "Disconnected"].map((item) => <button className={filter === item ? "active" : ""} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div>
              </div>
              <div className="table-scroll"><table className="admin-table"><thead><tr><th>Trader</th><th>Platform &amp; server</th><th>Class</th><th className="right">ROI</th><th className="right">Max DD</th><th>Synchronization</th><th>Status</th></tr></thead><tbody>{accounts.map((account) => <tr key={account.id}><td><b>{account.name}</b><small>{account.country} · {account.email}</small></td><td><b>{account.broker}</b><small>{account.id}</small></td><td>{account.type}</td><td className="right">{account.roi == null ? "—" : `${account.roi.toFixed(2)}%`}</td><td className="right">{account.drawdown == null ? "—" : `${account.drawdown.toFixed(2)}%`}</td><td>{account.audit}</td><td><span className={`status-tag ${account.status.toLowerCase().replace(/ /g, "-")}`}>{account.status}</span></td></tr>)}</tbody></table>{data && !accounts.length && <p className="notice">No accounts match this status or search.</p>}</div>
            </section>
          </div>
          <aside className="admin-dashboard-secondary">
            <section className="panel demo-moderation-panel admin-dashboard-panel" id="demo-profiles">
              <div className="admin-panel-heading">
                <div><span className="admin-panel-icon"><Icon>science</Icon></span><div><h2>Demo sample profiles</h2><p>Separate from the public leaderboard.</p></div></div>
                <span className="demo-only-tag">DEMO ONLY</span>
              </div>
              {demoDeleteError && <p className="form-error" role="alert">{demoDeleteError}</p>}
              <div className="table-scroll"><table className="admin-table"><thead><tr><th>Sample trader</th><th>Country</th><th>Platform</th><th>Action</th></tr></thead><tbody>{demoEntries.map((entry) => <tr key={entry.id}><td><b>{entry.name}</b><small>@{entry.username}</small></td><td>{entry.country}</td><td>{entry.platform}</td><td><button className="button button-light small" type="button" disabled={deletingDemoId === entry.id} onClick={() => void deleteDemoEntry(entry.id)}>{deletingDemoId === entry.id ? "Deleting…" : "Delete sample"}</button></td></tr>)}</tbody></table>{data && demoEntries.length === 0 && <p className="notice">No demo sample profiles remain.</p>}</div>
            </section>
            <section className="season-banner admin-protection-card" id="awards">
              <div><span className="season-chip">Eligibility rules</span><h2>Verified account standards</h2><p>Only provider-verified Real accounts qualify for the public leaderboard. Demo and unverified accounts remain separate.</p></div>
              <div className="season-kpis"><span>Verified Real required <b>Yes</b></span><span>Demo ranked <b>No</b></span></div>
            </section>
          </aside>
        </div>
        <p className="demo-caption">Displayed account statuses and performance metrics are sourced from the backend. No verification or performance data is manually generated.</p>
      </main>
    </div>
  </div>;
}

function AdminGate({ theme, onToggleTheme }: { theme: ThemeMode; onToggleTheme: () => void }) {
  const [authorized, setAuthorized] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/session", { credentials: "include" })
      .then((response) => {
        if (active) {
          setAuthorized(response.ok);
          setChecking(false);
        }
      })
      .catch(() => {
        if (active) {
          setAuthorized(false);
          setChecking(false);
        }
      });
    return () => { active = false; };
  }, []);

  if (checking) return <main className="portal-page"><p className="subtle">Checking administrator access…</p></main>;
  return authorized ? <AdminConsole theme={theme} onToggleTheme={onToggleTheme} /> : <Navigate to="/admin/login" replace />;
}

function AdminLogin() {
  const navigate = useNavigate();
  const { data: setupStatus, error: setupStatusError } = useApi<{ registrationAvailable: boolean }>("/api/admin/setup-status");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<"register" | "login">("register");
  const registrationAvailable = setupStatus?.registrationAvailable === true;
  const isRegistering = registrationAvailable && mode === "register";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const formData = new FormData(event.currentTarget);
    const username = formData.get("username");
    const password = formData.get("password");
    const confirmPassword = formData.get("confirmPassword");
    if (isRegistering && password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch(isRegistering ? "/api/admin/register" : "/api/admin/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isRegistering
          ? { username, password, confirmPassword }
          : { username, password })
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? (isRegistering ? "Registration failed." : "Sign-in failed."));
      navigate("/admin", { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not reach the server. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!setupStatus && !setupStatusError) {
    return <main className="portal-page"><p className="subtle">Checking administrator setup…</p></main>;
  }

  return <main className="register-page admin-login-page">
    <section className="panel admin-login-panel">
      <div className="form-section-title"><span><Icon>shield_lock</Icon></span><div><h1>{isRegistering ? "Create Super Admin" : "Super Admin Login"}</h1><p>{isRegistering ? "Create the first administrator account." : "Sign in with your administrator username and password."}</p></div></div>
      <form className="admin-login-form" onSubmit={submit}>
        {setupStatusError && <p className="form-error" role="alert">Could not check administrator setup: {setupStatusError}</p>}
        <label>Username<input name="username" autoComplete="username" required minLength={3} maxLength={32} pattern="[a-zA-Z0-9._-]+" /></label>
        <label>Password<PasswordInput name="password" autoComplete={isRegistering ? "new-password" : "current-password"} required minLength={isRegistering ? 12 : 1} maxLength={128} /></label>
        {isRegistering && <label>Confirm password<PasswordInput name="confirmPassword" autoComplete="new-password" required minLength={12} maxLength={128} /></label>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="button button-primary" type="submit" disabled={isSubmitting || Boolean(setupStatusError)}>{isSubmitting ? isRegistering ? "Creating account…" : "Signing in…" : isRegistering ? "Create administrator" : "Sign in"} <Icon>arrow_forward</Icon></button>
      </form>
      {registrationAvailable && <button className="text-link admin-mode-toggle" type="button" disabled={isSubmitting} onClick={() => { setMode((current) => current === "register" ? "login" : "register"); setError(""); }}>{isRegistering ? "Already have an account? Sign in" : "Create the first admin account"}</button>}
      <p className="admin-login-note">First-admin registration is available only while no administrator exists. Passwords must be at least 12 characters. In production, configure an administrator through the backend environment.</p>
      <Link className="text-link" to="/">← Return to public leaderboard</Link>
    </section>
  </main>;
}

export default App;
