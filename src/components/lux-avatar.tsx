"use client";

import { getLuxItem, type LuxProfile } from "@/lib/lumen";

export function LuxAvatar({
  avatar,
  effectId,
  accessoryId,
  size = 44,
}: {
  avatar: string;
  effectId?: string | null;
  accessoryId?: string | null;
  size?: number;
}) {
  const fx = getLuxItem(effectId || undefined);
  const acc = getLuxItem(accessoryId || undefined);
  return (
    <span className="lux-avatar-wrap" style={{ width: size, height: size }}>
      <span
        className={`lux-avatar-ring ${fx ? "has-fx" : ""}`}
        style={fx ? { background: fx.preview } : undefined}
        aria-hidden="true"
      />
      <span className="lux-avatar-core" style={{ fontSize: Math.round(size * 0.46) }}>
        {avatar || "✦"}
      </span>
      {acc && (
        <span className="lux-avatar-acc" style={{ fontSize: Math.round(size * 0.42) }} aria-hidden="true">
          {acc.preview}
        </span>
      )}
    </span>
  );
}

export function LuxName({
  name,
  colorId,
  fontId,
  tagId,
}: {
  name: string;
  colorId?: string | null;
  fontId?: string | null;
  tagId?: string | null;
}) {
  const col = getLuxItem(colorId || undefined);
  const font = getLuxItem(fontId || undefined);
  const tag = getLuxItem(tagId || undefined);
  const isGrad = Boolean(col?.preview.includes("gradient"));
  const tagIsGrad = Boolean(tag?.preview.includes("gradient"));

  return (
    <span className="lux-name-row">
      <strong
        className={isGrad ? "lux-grad-text" : ""}
        style={{
          ...(col && !isGrad ? { color: col.preview } : {}),
          ...(col && isGrad ? { backgroundImage: col.preview } : {}),
          ...(font ? { fontFamily: font.preview } : {}),
        }}
      >
        {name}
      </strong>
      {tag && (
        <span
          className="lux-tag-badge"
          style={
            tagIsGrad
              ? { background: tag.preview, color: "#07101d" }
              : { borderColor: tag.preview, color: tag.preview, background: `color-mix(in srgb, ${tag.preview} 15%, transparent)` }
          }
        >
          {tag.badgeText || tag.name}
        </span>
      )}
    </span>
  );
}

export function LuxProfilePill({ profile }: { profile: LuxProfile }) {
  return (
    <span className="lux-profile-pill">
      <LuxAvatar avatar={profile.avatar} effectId={profile.equipped.effect} accessoryId={profile.equipped.accessory} size={28} />
      <LuxName name={profile.username} colorId={profile.equipped.color} fontId={profile.equipped.font} tagId={profile.equipped.tag} />
    </span>
  );
}
