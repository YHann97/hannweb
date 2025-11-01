// components/BlogCarousel.jsx

import React from 'react';

// Mock data for your blog posts.
// Replace this with your actual data from Substack, maybe fetched via an API.
const blogPosts = [
  {
    id: 'slide1',
    title: "Saint Andrew's Got Talent",
    excerpt: 'Coming to Singapore, it really challenged me to go beyond what I was familiar with. From staying in a new dorm, to meeting new people/community, to pushing myself to try new experiences that I would have been too shy in the past.',
    imageUrl: 'https://substackcdn.com/image/fetch/w_1456,c_limit,f_webp,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F1dd3e91e-e82c-44eb-9881-f71a2ae2ef89_2048x1236.jpeg',
    substackUrl: 'https://hannliew.substack.com/p/saint-andrews-got-talent',
  },
  {
    id: 'slide2',
    title: 'NUS Science Research Programme',
    excerpt: 'At the beginning of the year, around February or so, I signed up for a science research programme with the National University of Singapore. Delightfully, I managed to secure a spot in the programme, and was the sole participant from my school in the programme.',
    imageUrl: 'https://substackcdn.com/image/fetch/w_1456,c_limit,f_webp,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F06a8f8a0-cb57-4d5f-bd2e-c1cfa32ec116_3648x2432.heic',
    substackUrl: 'https://hannliew.substack.com/p/nus-science-research-programme',
  },
  {
    id: 'slide3',
    title: 'Saints Advocate',
    excerpt: '“Community”, a phrase that well-describes my journey with Saints Advocate. From young adults to the elderly, my experience has developed and immersed myself right into Singapore’s multicultural and diverse society, understanding its struggles and aspirations.',
    imageUrl: 'https://substackcdn.com/image/fetch/w_1456,c_limit,f_webp,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F058b8f36-508b-4a5f-9e8c-f864ab72a9e5_4032x3024.jpeg',
    substackUrl: 'https://hannliew.substack.com/p/saints-advocate',
  },
  {
    id: 'slide4',
    title: 'NUS ISS Learning Festival 2024',
    excerpt: 'Overall, during NUS ISS Learning Festival I realised the importance in striking a careful balance between the advancement and improvement of technology, while ensuring effective legislative and governance is simultaneously introduced to ensure confidence and trust between stakeholders are protected.',
    imageUrl: 'https://substackcdn.com/image/fetch/w_1456,c_limit,f_webp,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F5f1eadaa-8456-44fa-b358-632be7a57d7b_4032x3024.heic',
    substackUrl: 'https://hannliew.substack.com/p/nus-iss-learning-festival',
  },
];

const BlogCarousel = () => {
  return (
    <section className="py-12 bg-base-200">
      <header className="bg-base-200">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <h1 className="text-3xl font-serif tracking-tight text-gray-900">Highlights</h1>
        </div>
      </header>
      <div className="container mx-auto px-4">
        
        {/* Main Carousel Container */}
        <div className="carousel carousel-center w-full p-4 space-x-4 rounded-box shadow-lg">
          {blogPosts.map((post, index) => {
            // Determine the ID of the next slide
            const nextSlideIndex = (index + 1) % blogPosts.length;
            const nextSlideId = blogPosts[nextSlideIndex].id;

            // Check if it's the last slide
            const isLastSlide = index === blogPosts.length - 1;

            return (
              <div key={post.id} id={post.id} className="carousel-item relative w-full">
                
                {/* Card for the Blog Post */}
                <div className="card w-full lg:card-side bg-base-200">
                  <figure className="lg:w-1/2">
                    <img src={post.imageUrl} alt={`Illustration for ${post.title}`} className="w-full h-full object-cover" />
                  </figure>
                  <div className="card-body lg:w-1/2">
                    <h3 className="card-title text-2xl font-serif font-normal italic">{post.title}</h3>
                    <p className="text-md font-serif font-extralight">{post.excerpt}</p>
                    <div className="card-actions justify-end items-center mt-4 space-x-2">
                      <button className="btn sm:btn-md md:btn-md lg:btn-lg font-sans">
                      <a href={post.substackUrl} target="_blank" rel="noopener noreferrer">
                        Read on Substack
                      </a>
                      </button>
                      <a href={`#${nextSlideId}`} className="btn btn-circle btn-outline">
                        {/* If it's the last slide, show a "return" arrow, otherwise show a "next" arrow */}
                        {isLastSlide ? '↩' : '→'}
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
        {/* The pebble/dot navigation has been removed as requested. */}
      </div>
    </section>
  );
};

export default BlogCarousel;