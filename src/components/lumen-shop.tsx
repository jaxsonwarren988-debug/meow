"use client";

import { useEffect, useState } from "react";
import {
  AVATAR_PRESETS,
  DEFAULT_LUX_PROFILE,
  LUX_DAILY_AMOUNT,
  LUX_DAY_MS,
  LUX_PROMO_CODES,
  LUX_SHOP_ITEMS,
  type LuxCategory,
  type LuxProfile,
  type LuxShopItem,
} from "@/lib/lumen";
import { useGalaxy } from "./galaxy-provider";
import { LuxAvatar, LuxName } from "./lux-avatar";
import { Icon } from "./icons";
import { SiteHeader } from "./site-header";

const CATS: Array<{ id: "all" | LuxCategory; label: string }> = [
  { id: "all", label: "All" },
  { id: "accessory", label: "Accessories" },
  { id: "effect", label: "Aura Rings" },
  { id: "tag", label: "Tags" },
  { id: "color", label: "Name Colors" },
  { id: "font", label: "Fonts" },
];

export function LumenShop() {
  const { state, update, notify } = useGalaxy();
  const profile: LuxProfile = state.luxProfile || DEFAULT_LUX_PROFILE;
  const [cat, setCat] = useState<"all" | LuxCategory>("all");
  const [code, setCode] = useState("");
  const [codeMsg, setCodeMsg] = useState("");
  const [now, setNow] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => setNow(Date.now()), 0);
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => { clearTimeout(t); clearInterval(id); };
  }, []);

  const patchProfile = (fn: (p: LuxProfile) => LuxProfile) => {
    update((s) => ({ ...s, luxProfile: fn(s.luxProfile || DEFAULT_LUX_PROFILE) }));
  };

  const canClaim = now > 0 && now - (profile.lastDaily || 0) >= LUX_DAY_MS;
  const msLeft = Math.max(0, LUX_DAY_MS - (now - (profile.lastDaily || 0)));
  const hrsLeft = Math.ceil(msLeft / 3_600_000);

  const claimDaily = () => {
    if (!canClaim) { notify(`Next daily reward in ~${hrsLeft}h`); return; }
    patchProfile((p) => ({ ...p, balance: p.balance + LUX_DAILY_AMOUNT, lastDaily: Date.now() }));
    notify(`Claimed +${LUX_DAILY_AMOUNT} Lux!`);
  };

  const redeem = (e: React.FormEvent) => {
    e.preventDefault();
    const key = code.trim().toUpperCase();
    if (!key) return;
    if (profile.redeemed.includes(key)) { setCodeMsg("You already redeemed that code."); return; }
    const reward = LUX_PROMO_CODES[key];
    if (!reward) { setCodeMsg("Invalid code. Try FUSION, LUMEN, GALAXY11, WINTER, or MACOS."); return; }
    patchProfile((p) => ({
      ...p,
      balance: p.balance + (reward.lux || 0),
      owned: [...new Set([...p.owned, ...(reward.items || [])])],
      redeemed: [...p.redeemed, key],
    }));
    setCode("");
    setCodeMsg(reward.message);
    notify(reward.message);
  };

  const buyOrEquip = (item: LuxShopItem) => {
    const owned = profile.owned.includes(item.id);
    const equipped = profile.equipped[item.category] === item.id;
    if (owned) {
      patchProfile((p) => ({
        ...p,
        equipped: { ...p.equipped, [item.category]: equipped ? undefined : item.id },
      }));
      notify(equipped ? `Unequipped ${item.name}` : `Equipped ${item.name}!`);
      return;
    }
    if (item.codeOnly) { notify("This item is unlocked via a promo code!"); return; }
    if (profile.balance < item.price) { notify(`Need ${item.price - profile.balance} more Lux!`); return; }
    patchProfile((p) => ({
      ...p,
      balance: p.balance - item.price,
      owned: [...new Set([...p.owned, item.id])],
      equipped: { ...p.equipped, [item.category]: item.id },
    }));
    notify(`Purchased & equipped ${item.name}!`);
  };

  const items = LUX_SHOP_ITEMS.filter((i) => cat === "all" || i.category === cat);

  return (
    <>
      <SiteHeader />
      <main className="page page-medium">
        <header className="compact-page-head">
          <div>
            <h1>Lux Cosmetic Shop</h1>
            <p className="page-subtitle">Customize your Galaxy × Lumen identity for the Menu &amp; Community Chat. Everything saves automatically.</p>
          </div>
          <div className="head-stats">
            <span className="lux-balance-pill">✦ {profile.balance.toLocaleString()} LUX</span>
            <button type="button" className={`btn ${canClaim ? "primary" : ""}`} disabled={!canClaim} onClick={claimDaily}>
              <Icon name="gift" size={14} /> {canClaim ? `Claim +${LUX_DAILY_AMOUNT}` : `Next in ${hrsLeft}h`}
            </button>
          </div>
        </header>

        {/* Live Profile Preview + Editor + Promo Code */}
        <section className="lux-top-grid">
          <div className="surface lux-preview-card">
            <LuxAvatar avatar={profile.avatar} effectId={profile.equipped.effect} accessoryId={profile.equipped.accessory} size={74} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <LuxName name={profile.username} colorId={profile.equipped.color} fontId={profile.equipped.font} tagId={profile.equipped.tag} />
              <p style={{ margin: "4px 0 10px", fontSize: 12, color: "var(--muted)" }}>{profile.status || "Online"} · {profile.owned.length} items owned</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input
                  className="text-input"
                  style={{ maxWidth: 165, minHeight: 32, fontSize: 12 }}
                  value={profile.username}
                  onChange={(e) => patchProfile((p) => ({ ...p, username: e.target.value.slice(0, 32) }))}
                  onBlur={() => { if (!profile.username.trim()) patchProfile((p) => ({ ...p, username: "Explorer" })); }}
                  placeholder="Username"
                  aria-label="Username"
                />
                <input
                  className="text-input"
                  style={{ maxWidth: 190, minHeight: 32, fontSize: 12 }}
                  value={profile.status}
                  onChange={(e) => patchProfile((p) => ({ ...p, status: e.target.value.slice(0, 60) }))}
                  placeholder="Status message"
                  aria-label="Status message"
                />
              </div>
              <div style={{ display: "flex", gap: 4, flexWrap: "wrap", marginTop: 8 }}>
                {AVATAR_PRESETS.map((av) => (
                  <button
                    key={av}
                    type="button"
                    className={`badge-pick ${profile.avatar === av ? "active" : ""}`}
                    onClick={() => patchProfile((p) => ({ ...p, avatar: av }))}
                    aria-label={`Use avatar ${av}`}
                  >
                    {av}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <form className="surface studio-panel" onSubmit={redeem} style={{ display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}>
            <div className="studio-panel-head" style={{ paddingBottom: 8 }}><Icon name="sparkles" size={15} /><h2>Redeem Code</h2></div>
            <div style={{ display: "flex", gap: 8 }}>
              <input className="text-input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="Try FUSION or LUMEN…" aria-label="Promo code" />
              <button type="submit" className="btn primary">Redeem</button>
            </div>
            <small style={{ color: codeMsg.includes("Unlocked") || codeMsg.includes("Welcome") || codeMsg.includes("bonus") ? "#86efac" : "var(--subtle)", fontSize: 11 }}>
              {codeMsg || "Codes: FUSION · LUMEN · GALAXY11 · WINTER · MACOS"}
            </small>
          </form>
        </section>

        <div className="cat-scroll" style={{ marginTop: 18 }}>
          {CATS.map((c) => (
            <button key={c.id} type="button" className={`cat-chip ${cat === c.id ? "active" : ""}`} onClick={() => setCat(c.id)}>{c.label}</button>
          ))}
        </div>

        <div className="lux-grid">
          {items.map((item) => {
            const owned = profile.owned.includes(item.id);
            const equipped = profile.equipped[item.category] === item.id;
            return (
              <article key={item.id} className={`surface lux-item ${equipped ? "is-equipped" : ""}`}>
                <div className="lux-item-swatch">
                  {item.category === "accessory" && <span style={{ fontSize: 30 }}>{item.preview}</span>}
                  {item.category === "effect" && <span className="lux-ring-demo" style={{ background: item.preview }} />}
                  {item.category === "tag" && (
                    <span className="lux-tag-badge" style={item.preview.includes("gradient") ? { background: item.preview, color: "#07101d" } : { borderColor: item.preview, color: item.preview }}>
                      {item.badgeText}
                    </span>
                  )}
                  {item.category === "color" && (
                    <strong className={item.preview.includes("gradient") ? "lux-grad-text" : ""} style={item.preview.includes("gradient") ? { backgroundImage: item.preview, fontSize: 18 } : { color: item.preview, fontSize: 18 }}>
                      Aa
                    </strong>
                  )}
                  {item.category === "font" && <strong style={{ fontFamily: item.preview, fontSize: 18 }}>Lumen</strong>}
                </div>
                <div className="lux-item-body">
                  <h3>{item.name}</h3>
                  <p>{item.desc}</p>
                </div>
                <button
                  type="button"
                  className={`btn ${equipped ? "applied" : owned ? "" : "primary"}`}
                  style={{ minHeight: 32, fontSize: 11.5, width: "100%" }}
                  disabled={!owned && item.codeOnly}
                  onClick={() => buyOrEquip(item)}
                >
                  {equipped ? "Equipped ✓" : owned ? "Equip" : item.codeOnly ? "Code Only" : `Buy · ✦ ${item.price}`}
                </button>
              </article>
            );
          })}
        </div>
      </main>
    </>
  );
}
