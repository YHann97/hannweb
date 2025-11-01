import NavBar from "./components/Navbar/NavBar";
import Footer from "./components/Footer/Footer";
import Image from 'next/image';

export default function Home() {
  return (
    <main>
    <NavBar/>
    <div
  className="hero min-h-screen"
  style={{
    backgroundImage: "url(/img/IntroPicV2.png)",
  }}>
  <div className="hero-content text-info-content text-center">
    <div className="max-w-md">
      <h1 className="mb-5 text-9xl font-serif text-black">Hann Liew</h1>
      <p className="mb-5 text-base font-sans font-light text-black">
        aviation enthusiast, programmer, always keen to learn more about the wooorld
      </p>
      <button className="btn sm:btn-md md:btn-md lg:btn-lg rounded-full font-sans btn-outline text-black"><a href="/portfolio">Learn More</a></button>
    </div>
  </div>
</div>

 <div className="flex flex-wrap gap-3 px-6 py-6 flex-row">

<ul className="timeline timeline-snap-icon max-md:timeline-compact timeline-vertical">
  <li>
    <hr className="bg-primary" />
    <div className="timeline-middle ">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="text-primary h-5 w-5"
      >
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
          clipRule="evenodd"
        />
      </svg>
    </div>
    <div className="timeline-start mb-10 md:text-end font-sans">
      <time className="font-serif italic">2019-2023</time>
      <div className="text-lg font-serif italic">Chung Ling Private High School (Penang)</div>
      <div className="text-md font-sans font-extralight italic">
      5 Years of IGCSE education, taking triple sciences and languages. Langauges include Chinese, English and Malay. Actively partcipated in Creative Electronics Club, clinching numerous engineering and innovation awards. 
    </div>
    </div>
    <hr className="bg-primary" />
  </li>
  <li>
    <hr className="bg-primary" />
    <div className="timeline-middle">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="text-primary h-5 w-5"
      >
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
          clipRule="evenodd"
        />
      </svg>
    </div>
    <div className="timeline-end md:mb-10 font-sans">
      <time className="font-serif italic">2024-2025</time>
      <div className="text-lg font-serif italic">Saint Andrew's Junior College (Singapore)</div>
      <div className="text-md font-sans font-extralight italic">
      Receipient of MOE ASEAN Pre-U Scholarship, currently taking Singapore-GCE Advanced Levels with 4 H2 Subjects (PCME). Member of Saints Advocate, CCA focused on community service learning.
      </div>
    </div>
    <hr className="bg-primary" />
  </li>
  <li>
    <hr className="bg-primary" />
    <div className="timeline-middle">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="h-5 w-5"
      >
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
          clipRule="evenodd"
        />
      </svg>
    </div>
    <div className="timeline-start mb-10 md:text-end font-serif">
      <time className="font-serif italic">2026 onwards</time>
      <div className="text-lg font-serif italic">To where the world leads me to...</div>
      
    </div>
  </li>
</ul>

</div>
<header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Non-Academic Awards</h1>
          </div>
    </header>


<div className="bg-base-100 flex flex-wrap gap-3 px-6 py-6 flex-row">
<div className="stats shadow-sm flex-auto">
  <div className="stat place-items-center">
    <div className="stat-title">SA Got Talent</div>
    <div className="stat-value">1st Runner Up</div>
    <div className="stat-desc">Perfect - Ed Sheeran</div>
  </div>

  <div className="stat place-items-center">
    <div className="stat-title">Saints MUN 2025</div>
    <div className="stat-value">Verbal Commendation</div>
    <div className="stat-desc">US House of Representatives</div>
  </div>

  <div className="stat place-items-center">
    <div className="stat-title">NUS SRP</div>
    <div className="stat-value">Enrichment</div>
    <div className="stat-desc">June 2024 - May 2025</div>
  </div>
</div>
</div>

<header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Academic Awards</h1>
          </div>
</header>

<div className="bg-base-100 flex flex-wrap gap-3 px-6 py-6 flex-row">
<div className="stats shadow-sm flex-auto">
  <div className="stat place-items-center">
    <div className="stat-title">Subject Awards</div>
    <div className="stat-value">Jacob Ballas (Bronze)</div>
    <div className="stat-desc">A-Level Project Work</div>
  </div>

  <div className="stat place-items-center">
    <div className="stat-title">Science Cohort</div>
    <div className="stat-value">3rd</div>
    <div className="stat-desc">Preliminary Examinations</div>
  </div>

  <div className="stat place-items-center">
    <div className="stat-title">Character Awards</div>
    <div className="stat-value">Exemplary Character</div>
    <div className="stat-desc">Saint Andrew's Junior College</div>
  </div>
</div>
</div>

<div className="bg-base-100 flex flex-wrap gap-3 px-6 py-6 flex-row">
<div className="carousel rounded-box">
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={300}
      height={300}
      src="/img/Confucius.jpg"
      alt="Confucius" />
  </div>
  <div className="carousel-item">
    <Image 
      objectFit= "cover"
      width={300}
      height={300}
      src="/img/Ship.jpg"
      alt="Ship" />
  </div>
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={300}
      height={300}
      src="/img/VOBoys.jpg"
      alt="VO" />
  </div>
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={300}
      height={300}
      src="/img/Russell.jpg"
      alt="Russell" />
  </div>
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={300}
      height={300}
      src="/img/Farewell.jpg"
      alt="Farewell" />
  </div>
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={300}
      height={300}
      src="/img/Plane.jpg"
      alt="Plane" />
  </div>
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={300}
      height={300}
      src="/img/ETH.jpg"
      alt="ETH" />
  </div>
</div>


</div>


<div className="bg-base-100 flex flex-wrap gap-3 px-6 py-6 flex-row">

<div className="stats stats-vertical lg:stats-horizontal shadow-sm flex-auto order-2">
  <div className="stat">
    <div className="stat-title">IGCSE Results</div>
    <div className="stat-value">6A* 2A</div>
    <div className="stat-desc">May/June 2023 Series</div>
  </div>

  <div className="stat">
    <div className="stat-title">Current Results</div>
    <div className="stat-value">68 RP</div>
    <div className="stat-desc">UAS 2025</div>
  </div>

  <div className="stat">
    <div className="stat-title">A Level Prep (October 2025)</div>
    <div className="stat-value">98%</div>
    <div className="stat-desc">Source: myself</div>
  </div>
</div>
</div>
    <Footer/>
    </main>
  );
}