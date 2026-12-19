"use client";

import { useState } from "react";

const MAILTO = "mailto:davtekdon@gmail.com?subject=Bid for ad spot - SupportBay";

export default function TopBarAds() {
  return (
    <aside className="topbar-ads" aria-label="Advertising">
      <div className="topbar-ads-inner">
        <div className="topbar-ads-track">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <a
              key={n}
              href={MAILTO}
              className="topbar-ads-item"
              aria-label={`Ad spot — bid open, email davtekdon@gmail.com`}
            >
              <div className="topbar-ads-badge">AD SPOT — BID OPEN</div>
            </a>
          ))}
        </div>
      </div>
    </aside>
  );
}
