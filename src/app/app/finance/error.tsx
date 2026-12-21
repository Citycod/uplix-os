"use client";

export default function FinanceError({reset}:{error:Error & {digest?:string};reset:()=>void}) {
  return <section className="list-state" role="alert">
    <h1>Finance unavailable</h1>
    <p>Your finance data could not be loaded.</p>
    <button className="secondary-button" type="button" onClick={reset}>Try again</button>
  </section>;
}
