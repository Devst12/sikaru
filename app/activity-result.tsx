"use client";

import Link from "next/link";
import type { ReactNode } from "react";

export function ActivityResult({
  stars = 3,
  title,
  message,
  messageNepali,
  retryLabel = "Try again · फेरि गरौँ",
  nextLabel = "Next · अर्को",
  onRetry,
  onNext,
  nextHref,
  children,
}: {
  stars?: 0 | 1 | 2 | 3;
  title: string;
  message: string;
  messageNepali: string;
  retryLabel?: string;
  nextLabel?: string;
  onRetry: () => void;
  onNext?: () => void;
  nextHref?: string;
  children?: ReactNode;
}) {
  return <section className="activity-result-screen" role="dialog" aria-modal="true" aria-labelledby="activity-result-title">
    <div className="activity-result-card">
      <p className="activity-result-kicker">YOU DID IT · तपाईंले गर्नुभयो</p>
      {children}
      <h2 id="activity-result-title">{title}</h2>
      <div className="activity-result-stars" aria-label={`${stars} out of 3 stars`}>
        {[1, 2, 3].map((star) => <span className={star <= stars ? "earned" : ""} key={star}>★</span>)}
      </div>
      <p>{message}</p>
      <p lang="ne">{messageNepali}</p>
      <div className="activity-result-actions">
        <button className="secondary-action" onClick={onRetry}>{retryLabel}</button>
        {nextHref ? <Link className="primary-action" href={nextHref}>{nextLabel}</Link> : onNext ? <button className="primary-action" onClick={onNext}>{nextLabel}</button> : null}
      </div>
    </div>
  </section>;
}
