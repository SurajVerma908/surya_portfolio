import { Link } from "react-router-dom";
import Header from "../components/Header";
import Footer from "../components/Footer";

export default function NotFound() {
  return (
    <div className="not-found-page">
      <Header />
      <main className="not-found-content">
        <span>404 · PAGE NOT FOUND</span>
        <h1>This page isn’t here.</h1>
        <p>The address may be outdated, or the page may have moved.</p>
        <Link to="/">Return to home</Link>
      </main>
      <Footer />
    </div>
  );
}
