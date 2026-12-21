"use client";

export default function BooksError({reset}:{error:Error & {digest?:string};reset:()=>void}) {
  return <section className="list-state" role="alert"><h1>Books unavailable</h1><p>Your reading shelf could not be loaded.</p><button type="button" className="secondary-button" onClick={reset}>Try again</button></section>;
}
