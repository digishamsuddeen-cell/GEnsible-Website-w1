"use client";
import Script from "next/script";
import { useEffect, useState } from "react";
export function Analytics({ gaId, pixelId }: { gaId: string; pixelId: string }) {
  const ga = /^G-[A-Z0-9]+$/.test(gaId) ? gaId : "", px = /^\d{6,20}$/.test(pixelId) ? pixelId : "";
  const [ok, setOk] = useState<string | null>("unknown");
  useEffect(() => { try { setOk(localStorage.getItem("gensible_consent")); } catch { setOk("no"); } }, []);
  if (!ga && !px) return null;
  const choose = (v: string) => { try { localStorage.setItem("gensible_consent", v); } catch {} setOk(v); };
  return (
    <>
      {ok === null && (
        <section aria-label="Cookie choice" className="fixed inset-x-0 bottom-0 z-40 border-t border-ink bg-paper">
          <div className="wrap flex flex-wrap items-center justify-between gap-4 py-4"><p className="max-w-xl text-sm">May we use analytics cookies to see what people look at and how ads perform? The shop works the same either way.</p>
            <div className="flex gap-2"><button className="btn btn-line min-h-11! px-5!" onClick={() => choose("no")}>Decline</button><button className="btn min-h-11! px-5!" onClick={() => choose("yes")}>Accept</button></div></div>
        </section>
      )}
      {ok === "yes" && ga && <><Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} /><Script id="ga">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}</Script></>}
      {ok === "yes" && px && <Script id="meta-pixel">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${px}');fbq('track','PageView');`}</Script>}
    </>
  );
}
