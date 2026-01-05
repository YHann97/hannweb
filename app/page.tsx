import NavBar from "./components/Navbar/NavBar";
import Footer from "./components/Footer/Footer";
import Image from 'next/image';
import Milestones from "./components/Milestones/Milestones";
import Works from "./components/Works/Works";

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
        Always Making and Learning | Student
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
      <div className="text-lg font-serif italic">To be discovered...</div>
      
    </div>
  </li>
</ul>
</div>

<header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Notable Achievements</h1>
          </div>
</header>
<Milestones/>

<header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Works</h1>
          </div>
</header>
<Works/>

<div className="bg-base-100 flex flex-wrap gap-3 px-6 py-6 flex-row">
<div className="carousel rounded-box">
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={265}
      height={265}
      src="/img/CollegeDay.JPG"
      alt="College Day" />
  </div>
  <div className="carousel-item">
    <Image 
      objectFit= "cover"
      width={324}
      height={350}
      src="/img/Prelim.jpg"
      alt="Prelim" />
  </div>
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={302}
      height={303}
      src="/img/SRP.JPG"
      alt="SRP" />
  </div>
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={300}
      height={300}
      src="/img/Assembly.JPG"
      alt="Assembly" />
  </div>
  <div className="carousel-item">
    <Image
      objectFit= "cover"
      width={299}
      height={299}
      src="/img/VOBoys.jpg"
      alt="VO" />
  </div>
</div>
</div>
    <Footer/>
    </main>
  );
}