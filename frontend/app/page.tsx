import CountdownForm from "@/components/CountdownForm";
import CountdownList from "@/components/CountdownList";

export default function Home() {
  return (
    <main className="home">
      <h1 className="home__title">Countdowns</h1>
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
