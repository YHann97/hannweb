import NavBar from "./components/Navbar/NavBar";
import Footer from "./components/Footer/Footer";
import Image from 'next/image';
import Milestones from "./components/Milestones/Milestones";
import Works from "./components/Works/Works";
import Hero from "./components/Hero/Hero";

// Image data for carousel
const carouselImages = [
  { src: '/img/CollegeDay.JPG', alt: 'College Day' },
  { src: '/img/Prelim.jpg', alt: 'Prelim' },
  { src: '/img/SRP.JPG', alt: 'SRP' },
  { src: '/img/Assembly.JPG', alt: 'Assembly' },
  { src: '/img/VOBoys.jpg', alt: 'VO' },
];

export default function Home() {
  return (
    <main>
      <NavBar/>
      <Hero/>
      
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
            <div className="timeline-start mb-10 md:text-end font-sans px-2">
              <time className="font-serif">2019-2023</time>
              <div className="text-lg font-serif">Chung Ling Private High School (Penang)</div>
              <div className="text-md font-sans font-extralight">
                5 Years of IGCSE education, taking triple sciences and languages. Languages include Chinese, English and Malay. Actively participated in Creative Electronics Club, clinching numerous engineering and innovation awards. 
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
            <div className="timeline-end md:mb-10 font-sans px-2">
              <time className="font-serif">2024-2025</time>
              <div className="text-lg font-serif">Saint Andrew's Junior College (Singapore)</div>
              <div className="text-md font-sans font-extralight">
                Recipient of MOE ASEAN Pre-U Scholarship; completed Singapore-Cambridge GCE Advanced Levels with 4 H2 Subjects (PCME). Member of Saints Advocate, a CCA focused on community service learning.
              </div>
            </div>
            <hr className="bg-primary" />
          </li>
          <li>
            <hr className="bg-primary" />
            <div className="timeline-middle">
              <div
                className="h-4 w-4 rounded-full border-2 border-primary bg-base-100"
                aria-hidden="true"
              />
            </div>
            <div className="timeline-start mb-10 md:text-end font-sans px-2">
              <time className="font-serif">2026-2030</time>
              <div className="text-lg font-serif">NUS Business Analytics</div>
              <div className="text-md font-sans font-extralight">
                Y1S1 NUS Business Analytics student, interested in areas of<br/>Analytics and 'Making Things'
              </div>
            </div>
          </li>
        </ul>
      </div>

      <header className="bg-base-100">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-serif tracking-tight text-gray-900 border rounded-full px-4 py-4">Milestones</h2>
        </div>
      </header>
      <Milestones/>

      <header className="bg-base-100">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-serif tracking-tight text-gray-900 border rounded-full px-4 py-4">Projects</h2>
        </div>
      </header>
      <Works/>

      <div className="bg-base-100 px-6 py-6">
        <div className="carousel rounded-box gap-3 w-full">
          {carouselImages.map((image) => (
            <div
              key={image.src}
              className="carousel-item relative h-72 w-72 sm:h-80 sm:w-80 shrink-0 rounded-xl overflow-hidden"
            >
              <Image
                fill
                sizes="(max-width: 640px) 288px, 320px"
                src={image.src}
                alt={image.alt}
                className="object-cover"
              />
            </div>
          ))}
        </div>
      </div>

      <Footer/>
    </main>
  );
}