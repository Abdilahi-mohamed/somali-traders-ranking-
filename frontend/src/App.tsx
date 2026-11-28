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
  return <span className="brand-logo"><img src="/somtraders-logo.png" width={300} height={100} alt="SOMTRADERS Forex & Commodities" /></span>;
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

function Header() {
  const { data: providerStatus } = useApi<{ configured: boolean }>("/api/metaapi/status");
  return <header className="topbar">
    <Link className="brand" to="/"><BrandLogo /></Link>
    <nav className="topnav">
      <NavLink to="/">Leaderboard</NavLink>
    </nav>
    <div className="top-actions"><span className="live-pill">{providerStatus ? providerStatus.configured ? "MetaApi configured" : "Integration unavailable" : "Checking integration"}</span><Link className="button button-primary small" to="/register">Register <Icon>arrow_forward</Icon></Link></div>
  </header>;
}

function App() {
  const location = useLocation();
  const isDashboard = location.pathname === "/dashboard" || location.pathname.startsWith("/admin");
  return <>{isDashboard ? <PortalHeader /> : <Header />}<Routes>
    <Route path="/" element={<Leaderboard />} />
    <Route path="/register" element={<Register />} />
    <Route path="/dashboard" element={<TraderDashboard />} />
    <Route path="/admin/login" element={<AdminLogin />} />
    <Route path="/admin" element={<AdminGate />} />
    <Route path="*" element={<Leaderboard />} />
  </Routes></>;
}

function PortalHeader() {
  return <header className="portal-header"><Link className="brand" to="/"><BrandLogo /></Link><nav className="portal-nav"><NavLink to="/dashboard">Overview</NavLink><a href="#accounts">Trading accounts</a></nav><div className="top-actions"><span className="live-pill">Read-only account data</span><Link className="button button-light small" to="/">Public leaderboard</Link></div></header>;
}

function useApi<T>(path: string) {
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
  }, [path]);
  return { data, error };
}

function LoadError({ message }: { message: string }) {
  return <div className="notice error-notice">Could not load live data: {message}. Start the backend API and refresh.</div>;
}

function Leaderboard() {
  const { data, error } = useApi<{ traders: Trader[]; total: number }>("/api/leaderboard");
  const { data: demoData, error: demoError } = useApi<{ entries: DemoLeaderboardEntry[] }>("/api/leaderboard/demo");
  const [query, setQuery] = useState("");
  const [region, setRegion] = useState("all");
  const rows = (data?.traders ?? []).filter((trader) => `${trader.name} ${trader.country} ${trader.account} ${trader.platform}`.toLowerCase().includes(query.toLowerCase()))
    .filter((trader) => region === "all" || trader.country.toLowerCase() === region.toLowerCase());
  return <main className="public-page">
    <section className="ranking-hero">
      <div className="ranking-hero-copy"><p className="eyebrow">Somalia &amp; global diaspora</p><h1>Somali Trader Rankings</h1><p>Broker-verified MT4/MT5 Live and Real results, ranked with read-only data.</p><Link className="button button-primary" to="/register"><Icon>person_add</Icon> Register as a trader</Link></div>
      <img className="ranking-hero-logo" src="/somtraders-logo.png" width={300} height={100} alt="SOMTRADERS Forex & Commodities" />
    </section>
    {error && <LoadError message={error} />}
    <section className="leaderboard-section">
      <section className="filter-panel">
        <div className="filter-main"><label className="searchbox"><Icon>search</Icon><input aria-label="Search traders" placeholder="Search trader, broker, or country..." value={query} onChange={(event) => setQuery(event.target.value)} /></label><select aria-label="Filter by country" value={region} onChange={(event) => setRegion(event.target.value)}><option value="all">All countries</option>{[...new Set((data?.traders ?? []).map((trader) => trader.country))].sort().map((country) => <option value={country.toLowerCase()} key={country}>{country}</option>)}</select></div>
        <div className="tag-row"><span className="eyebrow">Eligibility</span><span className="chip active-chip">Verified Live/Real · {data?.total ?? "—"}</span></div>
      </section>
      <section className="leader-layout single-leader">
        <div className="table-card">
          <div className="table-heading"><div><h2 className="public-leaderboard-title">Public Leaderboard</h2><span className="status-tag">{data?.total ?? "—"} accounts</span></div><span className="sync-status">MetaApi data only</span></div>
          <div className="table-scroll"><table className="leader-table"><thead><tr><th>Rank</th><th>Trader &amp; country</th><th>Broker / platform</th><th className="right">ROI</th><th className="right">Total PNL</th><th className="right">Observed Max DD</th><th className="right">Win rate</th><th className="right">Balance</th></tr></thead><tbody>
            {rows.map((trader, index) => <tr key={trader.id}><td><span className="rank">{index + 1}</span></td><td><div className="person-cell"><span className="avatar">{trader.profilePicture ? <img src={trader.profilePicture} alt="" /> : trader.initials}</span><span><b>{trader.name}</b><small>{trader.country}</small></span></div></td><td><b>{trader.account}</b><small>{trader.platform} · Read-only</small></td><td className={`right ${trader.roi >= 0 ? "positive" : "negative"}`}>{trader.roi.toFixed(2)}%</td><td className="right">{trader.pnl == null ? "—" : `${trader.pnl.toLocaleString()} ${trader.currency ?? ""}`}</td><td className="right">{trader.drawdown == null ? "—" : `${trader.drawdown.toFixed(2)}%`}</td><td className="right">{trader.winRate == null ? "—" : `${trader.winRate.toFixed(2)}%`}</td><td className="right">{trader.balance == null ? "—" : `${trader.balance.toLocaleString()} ${trader.currency ?? ""}`}</td></tr>)}
            {!rows.length && <tr><td className="empty-row" colSpan={8}>No Verified Real accounts are available yet. Only accounts confirmed by MetaApi qualify.</td></tr>}
          </tbody></table></div>
          <div className="table-footer"><span>Showing {rows.length} of {data?.total ?? "—"} Verified Real accounts</span></div>
        </div>
      </section>
    </section>
    <section className="table-card demo-preview-card">
      <div className="table-heading"><div><h2 className="public-leaderboard-title">Sample profiles · Demo only</h2><span className="status-tag">Not ranked</span></div><span className="sync-status">Example data</span></div>
      <p className="demo-preview-note">These placeholder profiles demonstrate the leaderboard layout only. They are not verified traders and include no performance claims.</p>
      {demoError && <p className="notice error-notice">Could not load sample profiles: {demoError}</p>}
      {demoData === null && !demoError ? <p className="notice">Loading sample profiles…</p> : demoData?.entries.length
        ? <div className="table-scroll"><table className="leader-table"><thead><tr><th>Trader</th><th>Country</th><th>Platform</th><th>Account</th><th>Status</th></tr></thead><tbody>{demoData.entries.map((entry) => <tr key={entry.id}><td><b>{entry.name}</b><small>@{entry.username}</small></td><td>{entry.country}</td><td>{entry.platform}</td><td>{entry.account}</td><td><span className="demo-only-tag">DEMO ONLY</span></td></tr>)}</tbody></table></div>
        : <p className="notice">No sample profiles are available.</p>}
    </section>
    <footer className="footer"><span>© 2026 SomaliTraders Rank</span><span>Provider-synchronized metrics · Not financial advice</span><Link to="/dashboard">Trader portal</Link></footer>
  </main>;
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
          {step === 1 && <form className="registration-form" onSubmit={continueProfile}>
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
          </form>}
          {step === 2 && <form className="registration-form" onSubmit={continueAccount}>
            <div className="form-section-title"><span>02</span><div><h2>Trading account information</h2><p>Enter your MT4/MT5 account details, or skip this step until you have a Real account. Account type is determined by the broker, never selected here.</p></div></div>
            <div className="form-grid">
              <label>Trading platform<select name="platform" defaultValue="MT5"><option>MT4</option><option>MT5</option></select></label>
              <label>Broker name<input name="brokerName" list="broker-options" required minLength={2} maxLength={80} placeholder="e.g. Exness, IC Markets" /><datalist id="broker-options"><option value="Exness" /><option value="IC Markets" /><option value="Pepperstone" /><option value="XM" /><option value="FXTM" /></datalist></label>
              <label>Account Login ID<input name="accountNumber" required inputMode="numeric" pattern="[0-9]{4,20}" placeholder="4–20 digits" /></label>
              <label>Broker server<input name="server" required minLength={2} maxLength={120} placeholder="Exact server name" /></label>
              <label className="full-span">Investor Password (Optional – Read-Only Access)<PasswordInput name="investorPassword" autoComplete="off" maxLength={256} value={investorPassword} onChange={(event) => setInvestorPassword(event.target.value)} aria-describedby="investor-password-help" /><small id="investor-password-help">Enter your MT4/MT5 Investor Password to securely connect your trading account and retrieve its available balance, equity, trading history, and performance statistics. This access is intended for read-only monitoring and does not authorize trading or withdrawals.</small></label>
              <div className={`secure-connect full-span ${metaApiStatus && !metaApiStatus.configured ? "integration-unavailable" : ""}`} aria-live="polite"><Icon>{metaApiStatus?.configured ? "verified_user" : "info"}</Icon><div><b>{metaApiStatus ? metaApiStatus.configured ? "MetaApi integration configured" : "Integration Not Configured" : "Checking MetaApi integration status…"}</b><p>{metaApiStatus?.message ?? "Checking MetaApi integration status…"}</p></div></div>
            </div>
            <label className="toggle-row"><input name="showBalance" type="checkbox" checked={showBalance} onChange={(event) => setShowBalance(event.target.checked)} /><span><b>Show balance publicly</b><small>When off, the public profile shows performance percentages only.</small></span><span className={`toggle ${showBalance ? "on" : ""}`} aria-hidden="true"><i /></span></label>
            {registrationError && <p className="form-error" role="alert">{registrationError}</p>}
            <div className="form-actions"><button className="button button-light" onClick={() => setStep(1)} type="button">Back</button><button className="button button-primary" type="submit" name="connectionIntent" value="connect">Connect Trading Account <Icon>link</Icon></button><button className="button button-light" type="submit" name="connectionIntent" value="later">Connect Later <Icon>arrow_forward</Icon></button><button className="text-link" type="button" onClick={() => { setAccountDetails(null); setConnectOnRegistration(false); setInvestorPassword(""); setRegistrationError(""); setStep(3); }}>I don't have a real account yet</button></div>
          </form>}
          {step === 3 && <div className="registration-form">
            <div className="form-section-title"><span>03</span><div><h2>Review &amp; finish</h2><p>Review the profile and account details before saving.</p></div></div>
            <div className="review-list"><p><Icon>check_circle</Icon> Your trader profile will be saved in MongoDB.</p>{accountDetails && <p><Icon>check_circle</Icon> Your MT4/MT5 account metadata will be saved; only verified Real accounts can be ranked.</p>}<p><Icon>lock</Icon> Your website password is stored only as a salted scrypt hash.</p>{accountDetails && <p><Icon>lock</Icon> The Investor Password is encrypted with AES-256-GCM in the backend and sent to MetaApi only when you choose Connect Trading Account. It is never returned to the browser and is removed when you disconnect.</p>}</div>
            <div className="secure-connect"><Icon>{connectOnRegistration && investorPassword && metaApiStatus?.configured ? "sync" : "info"}</Icon><div><b>{!accountDetails ? "Profile-only test registration" : connectOnRegistration && investorPassword && metaApiStatus?.configured ? "MetaApi will connect after registration" : "You can connect later"}</b><p>{!accountDetails ? "No trading account, performance metrics, or leaderboard entry will be created. Add a real MT4/MT5 account from your dashboard when available." : connectOnRegistration && investorPassword && metaApiStatus?.configured ? "Registration completes independently; connection status will be reported separately." : metaApiStatus?.message ?? "You can finish registration without connecting a trading account."}</p></div></div>
            <div className="secure-connect"><Icon>badge</Icon><div><b>Awards identity review</b><p>Government ID and payout certificates are not uploaded here. A verified, access-controlled review flow must be in place before collecting identity documents.</p></div></div>
            {registrationError && <p className="form-error" role="alert">{registrationError}</p>}
            <div className="form-actions"><button className="button button-light" onClick={() => setStep(2)} type="button">Back</button><button className="button button-primary" disabled={isSubmitting} onClick={finishRegistration} type="button">{isSubmitting ? "Saving…" : "Create account"} <Icon>check</Icon></button></div>
          </div>}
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
    setAccessToken("");
  }

  const statusLabel = connectionStatusLabel;
  const canDisconnect = (account: Account) => account.has_connection && !["connecting", "disconnected"].includes(account.connection_status);
  const canRefresh = (account: Account) => providerStatus?.configured && account.has_connection &&
    ["connected", "verified_real", "demo_account", "contest_account", "pending_verification"].includes(account.connection_status);
  const formatMoney = (value: number | null, currency: string | null) => value === null ? "—" : `${value.toLocaleString()} ${currency ?? ""}`.trim();

  return <main className="portal-page">
    <div className="welcome-row"><div><div className="eyebrow">Trading account dashboard</div><h1>Your accounts</h1><p className="subtle">MetaApi investor-mode confirmation is required before an account can be ranked.</p></div>{accessToken && <button className="button button-light" onClick={signOut}><Icon>logout</Icon> Sign out</button>}</div>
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
  banned: boolean;
};

function AdminConsole() {
  const navigate = useNavigate();
  const { data, error } = useApi<{
    registeredTraders: number;
    verifiedTraders: number;
    pendingVerifications: number;
    flaggedAccounts: number;
    synchronizationEnabled: boolean;
    traders: AdminTrader[];
    demoEntries: DemoLeaderboardEntry[];
    accounts: Array<{ name: string; country: string; email: string; broker: string; id: string; type: string; roi: number | null; drawdown: number | null; audit: string; status: string }>;
  }>("/api/admin/overview");
  const [filter, setFilter] = useState("All");
  const [logoutError, setLogoutError] = useState("");
  const [moderationError, setModerationError] = useState("");
  const [moderatingTraderId, setModeratingTraderId] = useState("");
  const [traderBanOverrides, setTraderBanOverrides] = useState<Record<string, boolean>>({});
  const [demoDeleteError, setDemoDeleteError] = useState("");
  const [deletingDemoId, setDeletingDemoId] = useState("");
  const [deletedDemoIds, setDeletedDemoIds] = useState<Record<string, boolean>>({});
  const accounts = (data?.accounts ?? []).filter((account) => filter === "All" || account.status === filter);
  const demoEntries = (data?.demoEntries ?? []).filter((entry) => !deletedDemoIds[entry.id]);
  const traders = (data?.traders ?? []).map((trader) => ({
    ...trader,
    banned: traderBanOverrides[trader.id] ?? trader.banned
  }));
  async function toggleLeaderboardBan(trader: AdminTrader) {
    const banned = !trader.banned;
    setModerationError("");
    setModeratingTraderId(trader.id);
    try {
      const response = await fetch(`/api/admin/traders/${encodeURIComponent(trader.id)}/ban`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ banned })
      });
      const result = await response.json() as { banned?: boolean; error?: string };
      if (!response.ok) throw new Error(result.error ?? "Could not update this trader.");
      if (result.banned !== banned) throw new Error("The server returned an invalid moderation status.");
      setTraderBanOverrides((current) => ({ ...current, [trader.id]: banned }));
    } catch (cause) {
      setModerationError(cause instanceof Error ? cause.message : "Could not update this trader.");
    } finally {
      setModeratingTraderId("");
    }
  }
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
  return <main className="portal-page admin-page">
    {error && <LoadError message={error} />}
    <div className="welcome-row admin-title"><div><div className="eyebrow"><span className="secure-label"><Icon>shield</Icon> Authenticated console · Live database</span> Federation engine</div><h1>Super Admin Control Center</h1></div><button className="button button-light" onClick={logout}><Icon>logout</Icon> Sign out</button></div>
    {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
    <section className="metric-grid"><Metric title="Registered traders" value={`${data?.registeredTraders ?? "—"}`} note={`${data?.verifiedTraders ?? "—"} with Verified Real accounts`} icon="groups" /><Metric title="Pending connections" value={`${data?.pendingVerifications ?? "—"}`} note="No account type assumed" icon="hourglass_top" /><Metric title="Connection failures" value={`${data?.flaggedAccounts ?? "—"}`} note="Provider-reported failures" icon="warning" /><Metric title="Scheduled synchronization" value={data ? data.synchronizationEnabled ? "Configured" : "Unavailable" : "—"} note="15-minute in-process schedule" icon="bolt" green={data?.synchronizationEnabled} /></section>
    <section className="panel trader-moderation-panel"><div className="panel-heading"><div><h2>Trader leaderboard access</h2><p>Banning hides a trader from the public leaderboard without deleting their account or records.</p></div></div>{moderationError && <p className="form-error" role="alert">{moderationError}</p>}<div className="table-scroll"><table className="admin-table"><thead><tr><th>Trader</th><th>Email</th><th>Country</th><th>Leaderboard status</th><th>Action</th></tr></thead><tbody>{traders.map((trader) => <tr key={trader.id}><td><b>{trader.name}</b><small>@{trader.username}</small></td><td>{trader.email}</td><td>{trader.country}</td><td><span className={`status-tag leaderboard-moderation-status ${trader.banned ? "banned" : "active"}`}>{trader.banned ? "Banned" : "Active"}</span></td><td><button className={`button small ${trader.banned ? "button-primary" : "button-light"}`} type="button" disabled={moderatingTraderId === trader.id} onClick={() => void toggleLeaderboardBan(trader)}>{moderatingTraderId === trader.id ? "Saving…" : trader.banned ? "Restore" : "Ban"}</button></td></tr>)}</tbody></table>{data && traders.length === 0 && <p className="notice">No registered traders to moderate.</p>}</div></section>
    <section className="panel demo-moderation-panel"><div className="panel-heading"><div><h2>Demo sample profiles</h2><p>These examples are separate from the official leaderboard and can be deleted individually.</p></div></div>{demoDeleteError && <p className="form-error" role="alert">{demoDeleteError}</p>}<div className="table-scroll"><table className="admin-table"><thead><tr><th>Sample trader</th><th>Country</th><th>Platform</th><th>Label</th><th>Action</th></tr></thead><tbody>{demoEntries.map((entry) => <tr key={entry.id}><td><b>{entry.name}</b><small>@{entry.username}</small></td><td>{entry.country}</td><td>{entry.platform}</td><td><span className="demo-only-tag">DEMO ONLY</span></td><td><button className="button button-light small" type="button" disabled={deletingDemoId === entry.id} onClick={() => void deleteDemoEntry(entry.id)}>{deletingDemoId === entry.id ? "Deleting…" : "Delete sample"}</button></td></tr>)}</tbody></table>{data && demoEntries.length === 0 && <p className="notice">No demo sample profiles remain.</p>}</div></section>
    <section className="season-banner" id="awards"><div><span className="season-chip">Awards eligibility</span><h2>Annual Global Trader Awards</h2><p>Only Verified Real accounts are eligible. Demo and unverified accounts are excluded; award scoring is not available until ranking criteria are configured.</p></div><div className="season-kpis"><span>Verified Real required <b>Yes</b></span><span>Demo eligibility <b>No</b></span></div></section>
    <section className="panel moderation-panel"><div className="panel-heading"><div><h2>Accounts &amp; trader moderation</h2><p>Provider-derived account status and synchronized metrics.</p></div><div className="filter-tabs">{["All", "Verifying", "Connected", "Verified", "Rejected", "Connection Failed", "Connection Unavailable", "Disconnected"].map((item) => <button className={filter === item ? "active" : ""} onClick={() => setFilter(item)} key={item}>{item}</button>)}</div></div><div className="table-scroll"><table className="admin-table"><thead><tr><th>Trader</th><th>Platform &amp; server</th><th>Class</th><th className="right">ROI</th><th className="right">Max DD</th><th>Synchronization</th><th>Status</th></tr></thead><tbody>{accounts.map((account) => <tr key={account.id}><td><b>{account.name}</b><small>{account.country} · {account.email}</small></td><td><b>{account.broker}</b><small>{account.id}</small></td><td>{account.type}</td><td className="right">{account.roi == null ? "—" : `${account.roi.toFixed(2)}%`}</td><td className="right">{account.drawdown == null ? "—" : `${account.drawdown.toFixed(2)}%`}</td><td>{account.audit}</td><td><span className={`status-tag ${account.status.toLowerCase().replace(/ /g, "-")}`}>{account.status}</span></td></tr>)}</tbody></table>{!accounts.length && <p className="notice">No accounts match this status.</p>}</div></section>
    <p className="demo-caption">All listed statuses and metrics are read from the database. No verification or performance data is manually generated.</p>
  </main>;
}

function AdminGate() {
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
  return authorized ? <AdminConsole /> : <Navigate to="/admin/login" replace />;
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
