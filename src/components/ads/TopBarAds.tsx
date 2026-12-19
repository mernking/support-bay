"use client";

import { Fragment } from "react";

const MAILTO = "mailto:davtekdon@gmail.com?subject=Bid for ad spot - SupportBay";
const SPOTS = [1, 2, 3, 4, 5, 6];

export default function TopBarAds() {
  return (
    <aside className="topbar-ads" aria-label="Advertising">
      <div className="topbar-ads-inner">
        {/* Two identical sets: the track animates translateX(-50%), which
            shifts by exactly one set and loops seamlessly forever. */}
        <div className="topbar-ads-track">
          {[0, 1].map((copy) => (
            <Fragment key={copy}>
              {SPOTS.map((n) => (
                <a
                  key={n}
                  href={MAILTO}
                  className="topbar-ads-item"
                  aria-label={`Ad spot — bid open, email davtekdon@gmail.com`}
                  aria-hidden={copy === 1 || undefined}
                  tabIndex={copy === 1 ? -1 : undefined}
                >
                  <div className="topbar-ads-badge">AD SPOT — BID OPEN</div>
                </a>
              ))}
            </Fragment>
          ))}
        </div>
      </div>
    </aside>
  );
}
