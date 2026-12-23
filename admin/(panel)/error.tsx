"use client";
export default function E({ reset }: { error: Error; reset: () => void }) { return <div><h1 className="display mb-4 text-3xl">That did not load</h1><p className="mb-6">Nothing was changed. Try again, and check the server log if it keeps happening.</p><button className="btn" onClick={reset}>Try again</button></div>; }
