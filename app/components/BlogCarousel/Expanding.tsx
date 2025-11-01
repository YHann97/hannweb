// components/BlogCarousel.jsx

import React from 'react';

// Mock data for your blog posts.
// Replace this with your actual data from Substack, maybe fetched via an API.
const Expanding = [
  {
    id: 'expanding1',
    title: "Google DevFest",
    excerpt: 'With AI assistants are becoming increasingly common, they have become an important component of our everyday lives. From AI suggestions in our search results to its use in systems to speed up processes and improve efficiency.',
    imageUrl: 'https://substackcdn.com/image/fetch/$s_!0kbT!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fb485ccca-1221-4552-ad9e-c4cd8d35625f_4080x3072.heic', // Placeholder image
    substackUrl: 'https://hannliew.substack.com/p/google-devfest', // Replace with your actual post URL
  },
  {
    id: 'exapnding2',
    title: 'NUS ISS Learning Festival 2024',
    excerpt: 'Overall, during NUS ISS Learning Festival I realised the importance in striking a careful balance between the advancement and improvement of technology, while ensuring effective legislative and governance is simultaneously introduced to ensure confidence and trust between stakeholders are protected.',
    imageUrl: 'https://substackcdn.com/image/fetch/$s_!q3Lg!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F5f1eadaa-8456-44fa-b358-632be7a57d7b_4032x3024.heic', // Placeholder image
    substackUrl: 'https://hannliew.substack.com/p/nus-iss-learning-festival', // Replace with your actual post URL
  },
];

const expanding = () => {
  return (
    <section className="py-12 bg-base-100">
            <header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Expanding Perspectives</h1>
          </div>
    </header>
      <div className="container mx-auto px-4">
        
        {/* Main Carousel Container */}
        <div className="carousel carousel-center w-full p-4 space-x-4 rounded-box shadow-lg">
          {Expanding.map((post, index) => {
            // Determine the ID of the next slide
            const nextSlideIndex = (index + 1) % Expanding.length;
            const nextSlideId = Expanding[nextSlideIndex].id;

            // Check if it's the last slide
            const isLastSlide = index === Expanding.length - 1;

            return (
            <div key={post.id} id={post.id} className="carousel-item relative w-full">
              
              {/* Card for the Blog Post */}
              <div className="card w-full lg:card-side bg-base-100">
                <figure className="lg:w-1/2">
                    {/* Placeholder image. Replace `post.imageUrl` with your actual image paths. */}
                    <img src={post.imageUrl} alt={`Illustration for ${post.title}`} className="w-full h-full object-cover" />
                </figure>
                <div className="card-body lg:w-1/2">
                  <h3 className="card-title text-2xl font-serif font-normal italic">{post.title}</h3>
                  <p className="text-md font-serif font-extralight">{post.excerpt}</p>
                  <div className="card-actions justify-end mt-4">
                    <a href={post.substackUrl} target="_blank" rel="noopener noreferrer" className="btn sm:btn-md md:btn-md lg:btn-lg rounded-full font-sans btn-primary">
                      Read on Substack
                    </a>
                    <a href={`#${nextSlideId}`} className="btn sm:btn-md md:btn-md lg:btn-lg btn-circle btn-outline">
                        {/* If it's the last slide, show a "return" arrow, otherwise show a "next" arrow */}
                        {isLastSlide ? '←' : '→'}
                      </a>
                  </div>
                </div>
              </div>
            </div>
          );
          })}
        </div>
      </div>
    </section>
  );
};

export default expanding;