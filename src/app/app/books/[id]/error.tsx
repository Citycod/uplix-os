"use client";

export default function BookDetailError({reset}:{error:Error & {digest?:string};reset:()=>void}) {
  return <section className="list-state" role="alert"><h1>Book unavailable</h1><p>This book could not be loaded.</p><button type="button" className="secondary-button" onClick={reset}>Try again</button></section>;
}
