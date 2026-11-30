import { useRouter } from "@void/react";
import { useEffect } from "react";

/** `setTimeout` tåler ikke lengre ventetid enn dette (ca. 24,8 døgn). */
const MAX_DELAY = 2 ** 31 - 1;

/**
 * Henter siden på nytt fra serveren når `at` passeres, så en luke åpner seg
 * uten at man må laste siden selv. Ventetiden regnes ut fra serverens klokke,
 * så en feilstilt klokke i nettleseren ikke spiller noen rolle.
 */
export function useRefreshAt(at: Date | null, serverNow: Date): void {
  const router = useRouter();
  const delay = at ? at.getTime() - serverNow.getTime() : 0;

  useEffect(() => {
    if (delay <= 0 || delay > MAX_DELAY) return;
    // Et lite slingringsmonn, så serveren garantert har passert tidspunktet.
    const timer = setTimeout(() => router.refresh(), delay + 1000);
    return () => clearTimeout(timer);
  }, [delay, router]);
}
