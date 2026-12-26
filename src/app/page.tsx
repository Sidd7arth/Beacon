import { authenticated } from "../web.ts";
import { failure } from "../log.ts";
import Console from "./console.tsx";
export const dynamic = "force-dynamic";
export default async function Home() {
  try {
    return <Console signedIn={await authenticated()} />;
  } catch (error) {
    failure("owner.check.failed", error);
    return (
      <main className="offline">
        <h1>Workspace unavailable</h1>
        <p>The owner session could not be checked.</p>
        <a href="/">Try again</a>
      </main>
    );
  }
}
