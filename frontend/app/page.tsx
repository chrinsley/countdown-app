import CountdownForm from "@/components/CountdownForm";
import CountdownList from "@/components/CountdownList";
import { AuthControls } from "@/components/AuthProvider";

export default function Home() {
  return (
    <main className="home">
      <div className="home__header">
        <h1 className="home__title">Countdowns</h1>
        <AuthControls />
      </div>
      <div className="home__grid">
        <CountdownForm />
        <section aria-labelledby="your-countdowns">
          <h2 id="your-countdowns">Your countdowns</h2>
          <CountdownList />
        </section>
      </div>
    </main>
  );
}
