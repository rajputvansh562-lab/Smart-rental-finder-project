import { useEffect, useState } from "react";

/** Tells the app owner when the Google Maps key is rejected or over quota. */
export function MapsQuotaBanner() {
  const [exceeded, setExceeded] = useState(false);

  useEffect(() => {
    const onExceeded = () => setExceeded(true);
    window.addEventListener("gmp-quota-exceeded", onExceeded);
    // Google Maps calls this global when the key fails.
    Object.assign(window, {
      gm_authFailure: () => window.dispatchEvent(new CustomEvent("gmp-quota-exceeded")),
    });
    return () => window.removeEventListener("gmp-quota-exceeded", onExceeded);
  }, []);

  if (!exceeded) return null;
  return (
    <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
      The map could not load with the current Google Maps key. Listings and distances still work.
    </div>
  );
}
