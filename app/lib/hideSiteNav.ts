/**
 * Server-rendered rule that hides the global MEGA Devs navbar (tagged
 * data-site-nav in app/components/Navbar.tsx) on owner pages — portfolios and
 * builder sites — from the very first paint.
 */
export const HIDE_SITE_NAV = "[data-site-nav]{display:none!important}";
