// components/BlogCarousel.jsx

import React from 'react';

// Mock data for your blog posts.
// Replace this with your actual data from Substack, maybe fetched via an API.
const blogPosts = [
  {
    id: 'slide1',
    title: 'Saints Advocate',
    excerpt: '“Community”, a phrase that well-describes my journey with Saints Advocate. From young adults to the elderly, my experience has developed and immersed myself right into Singapore’s multicultural and diverse society, understanding its struggles and aspirations.',
    imageUrl: 'https://substackcdn.com/image/fetch/$s_!FfX9!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F794ef519-3de2-495c-804d-c29ce3bbbe6d_1280x719.heic', // Placeholder image
    substackUrl: 'https://hannliew.substack.com/p/saints-advocate', // Replace with your actual post URL
  },
];

const BlogCarousel = () => {
  return (
    <section className="py-12 bg-base-100">
            <header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Servant Leadership</h1>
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
              <div className="card w-full lg:card-side bg-base-100">
                <figure className="lg:w-1/2">
                    {/* Placeholder image. Replace `post.imageUrl` with your actual image paths. */}
                    <img src={post.imageUrl} alt={`Illustration for ${post.title}`} className="w-full h-full object-cover" />
                </figure>
                <div className="card-body lg:w-1/2">
                  <h3 className="card-title text-2xl font-serif font-normal italic">{post.title}</h3>
                  <p className="text-md font-serif font-extralight">{post.excerpt}</p>
                  <div className="card-actions justify-end mt-4">
                    <a href={post.substackUrl} target="_blank" rel="noopener noreferrer" className="btn sm:btn-md md:btn-md lg:btn-lg rounded-full font-sans btn-accent">
                      Read on Substack
                    </a>
                    <a href={`#${nextSlideId}`} className="btn sm:btn-md md:btn-md lg:btn-lg btn-circle btn-outline">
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
      </div>
    </section>
  );
};

export default BlogCarousel;