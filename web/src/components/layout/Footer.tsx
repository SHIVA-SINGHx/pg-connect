"use client";

import Link from "next/link";
import { ShieldCheck, Sparkles } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-pure-white border-t border-border-subtle mt-auto transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          {/* Brand info */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-white border border-border-subtle flex items-center justify-center overflow-hidden">
                <img
                  src="/pgconnect-icon.svg"
                  alt="PGConnect"
                  className="w-6 h-6 object-contain"
                />
              </div>
              <span className="font-extrabold text-lg text-on-surface tracking-tight">
                PGConnect
              </span>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed">
              Find your space. Find your vibe. Gurgaon&apos;s verified PG discovery, interested-seeker community, and roommate matchmaking platform.
            </p>
            <div className="flex items-center gap-2 text-xs text-secondary font-semibold mt-1">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Zero Brokerage</span>
            </div>
          </div>

          {/* Quick links: PGs */}
          <div>
            <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider mb-3">
              Explore PGs
            </h4>
            <ul className="space-y-2 text-xs text-on-surface-variant">
              <li>
                <Link href="/pgs?area=Sector%2022" className="hover:text-primary transition-colors">
                  PG in Sector 22
                </Link>
              </li>
              <li>
                <Link href="/pgs?area=Cyber%20City" className="hover:text-primary transition-colors">
                  PG in Cyber City
                </Link>
              </li>
              <li>
                <Link href="/pgs?area=Udyog%20Vihar" className="hover:text-primary transition-colors">
                  PG in Udyog Vihar
                </Link>
              </li>
              <li>
                <Link href="/pgs?gender=Female" className="hover:text-primary transition-colors">
                  Girls PGs in Gurgaon
                </Link>
              </li>
              <li>
                <Link href="/pgs?gender=Male" className="hover:text-primary transition-colors">
                  Boys PGs in Gurgaon
                </Link>
              </li>
            </ul>
          </div>

          {/* Roommates */}
          <div>
            <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider mb-3">
              For Seekers
            </h4>
            <ul className="space-y-2 text-xs text-on-surface-variant">
              <li>
                <Link href="/auth/login?role=seeker" className="hover:text-primary transition-colors">
                  Seeker Sign In
                </Link>
              </li>
              <li>
                <Link href="/auth/register?role=seeker" className="hover:text-primary transition-colors">
                  Create Seeker Profile
                </Link>
              </li>
              <li>
                <Link href="/roommates" className="hover:text-primary transition-colors">
                  Compatibility Roommates
                </Link>
              </li>
              <li>
                <Link href="/messages" className="hover:text-primary transition-colors">
                  Live Chat &amp; Connections
                </Link>
              </li>
            </ul>
          </div>

          {/* For Owners */}
          <div>
            <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider mb-3">
              PG Owners Portal
            </h4>
            <ul className="space-y-2 text-xs text-on-surface-variant">
              <li>
                <Link href="/auth/login?role=owner" className="hover:text-primary transition-colors font-semibold text-primary">
                  Owner Sign In
                </Link>
              </li>
              <li>
                <Link href="/auth/register?role=owner" className="hover:text-primary transition-colors">
                  Register as PG Owner
                </Link>
              </li>
              <li>
                <Link href="/list-your-pg" className="hover:text-primary transition-colors">
                  + List Your Property
                </Link>
              </li>
              <li>
                <Link href="/owner/dashboard" className="hover:text-primary transition-colors">
                  Manage Tenant Inquiries
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
          <p>© 2026 PGConnect NCR. Built for Gurgaon Seekers &amp; Hosts.</p>
          <div className="flex items-center gap-6">
            <Link href="/pgs" className="hover:text-primary transition-colors">
              Browse Spaces
            </Link>
            <Link href="/auth/login" className="hover:text-primary transition-colors">
              Account Portal
            </Link>
            <span className="flex items-center gap-1 text-on-surface-variant">
              Crafted with Gen-Z Vibes <Sparkles className="w-3.5 h-3.5 text-tertiary" />
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
