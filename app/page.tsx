import NavBar from "./components/Navbar/NavBar";
import Footer from "./components/Footer/Footer";
import Link from "next/link";

export default function Home() {
  return (
    <main>
    <NavBar/>
    <div
  className="hero min-h-screen"
  style={{
    backgroundImage: "url(/img/IntroPicV2.png)",
  }}>
  <div className="hero-overlay bg-opacity-10"></div>
  <div className="hero-content text-info-content text-center">
    <div className="max-w-md">
      <h1 className="mb-5 text-9xl font-serif">Hann Liew</h1>
      <p className="mb-5 text-base font-sans">
        aviation enthusiast, programmer, always keen to learn more about the wooorld
      </p>
      <button className="btn btn-xs sm:btn-sm md:btn-md lg:btn-lg rounded-full font-black"><a href="/about">About Me</a></button>
    </div>
  </div>
</div>
    <Footer/>
    </main>
  );
}