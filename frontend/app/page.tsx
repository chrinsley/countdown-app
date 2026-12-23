import CountdownForm from "@/components/CountdownForm";
import CountdownList from "@/components/CountdownList";
import RequireAuth from "@/components/RequireAuth";
import UserMenu from "@/components/UserMenu";

export default function Home() {
  return (
    <RequireAuth>
      <main className="home">
        <UserMenu />
        <header className="home__intro">
          <p className="home__eyebrow">Make the moment matter</p>
          <h1 className="home__title">Every moment, <span>in view.</span></h1>
          <p className="home__subtitle">Give the things you&apos;re looking forward to a place to count down.</p>
        </header>
        <div className="home__grid">
          <CountdownForm />
          <section aria-labelledby="your-countdowns">
            <h2 id="your-countdowns">Your countdowns</h2>
            <CountdownList />
          </section>
        </div>
      </main>
    </RequireAuth>
  );
}
