// app/site/[slug]/layout.tsx
import { HIDE_SITE_NAV } from "../../lib/hideSiteNav";

/** Builder sites belong to their owners: no MEGA Devs navbar (see [subdomain]/layout). */
export default function UserSiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <style>{HIDE_SITE_NAV}</style>
      {children}
    </>
  );
}
