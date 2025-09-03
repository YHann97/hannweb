// components/BlogCarousel.jsx

import React from 'react';

// Mock data for your blog posts.
// Replace this with your actual data from Substack, maybe fetched via an API.
const blogPosts = [
    {
    id: 'scholar1',
    title: 'NUS Science Research Programme',
    excerpt: 'At the beginning of the year, around February or so, I signed up for a science research programme with the National University of Singapore. Delightfully, I managed to secure a spot in the programme, and was the sole participant from my school in the programme. Excitement fuelled the months ahead, as it was my first dip in the field of research.',
    imageUrl: 'https://substackcdn.com/image/fetch/$s_!bdO9!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F06a8f8a0-cb57-4d5f-bd2e-c1cfa32ec116_3648x2432.heic', // Placeholder image
    substackUrl: 'https://hannliew.substack.com/p/nus-science-research-programme', // Replace with your actual post URL
  },
  {
    id: 'scholar2',
    title: 'Singapore International STEM Innovation Challenge (SISTEMIC)',
    excerpt: 'With “International” in its title, the participants of SISTEMIC come from all around. From United Kingdom, Australia to Japan, the event hosted a diverse group of students, allowing for significant exchanges of culture and traditions. In my group, there were participants from the local secondary schools, CHIJ St Nicholas to Commonwealth Sec, as well as our international friends from Cambodia and Taiwan.',
    imageUrl: 'https://substackcdn.com/image/fetch/$s_!kLHR!,w_1456,c_limit,f_webp,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F98e9355e-43be-43cb-820f-b731f1b8d325_3648x2736.heic', // Placeholder image
    substackUrl: 'https://hannliew.substack.com/p/singapore-international-stem-innovation', // Replace with your actual post URL
  },
  {
    id: 'scholar3',
    title: 'Singapore Science and Engineering Fair',
    excerpt: 'It has been sometime since we last met in Prof Nikolai’s lab for magnetic nanoparticles experiments. Both the teams from Temasek JC and Raffles Institution made it to the finals for SSEF 2025.',
    imageUrl: 'https://substackcdn.com/image/fetch/$s_!5ezU!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2Fd4780707-0e41-4f11-b60b-10230b8133bf.heic', // Placeholder image
    substackUrl: 'https://hannliew.substack.com/p/singapore-science-and-engineering', // Replace with your actual post URL
  },
  {
    id: 'scholar4',
    title: 'Behavioral Economics',
    excerpt: 'Governments want to introduce policies that can manipulate economic agents in the direction favoured. Neo-classical economists believe that agents are rational and selfish, and aim to maximise utility. These economic agent do not care of reputation loss, social norms, allowing for mathematical models/theories to be tested with empirical data.',
    imageUrl: 'https://assets.simpleviewinc.com/simpleview/image/fetch/c_limit,h_1200,q_75,w_1200/http://manchester.newmindmedia.com/wsimgs/the-university-of-manchester-min_1219152588.jpg', // Placeholder image
    substackUrl: 'https://hannliew.substack.com/p/behavioural-economics', // Replace with your actual post URL
  },
  {
    id: 'scholar5',
    title: "Saint Andrew's Got Talent",
    excerpt: 'Coming to Singapore, it really challenged me to go beyond what I was familiar with. From staying in a new dorm, to meeting new people/community, to pushing myself to try new experiences that I would have been too shy in the past.',
    imageUrl: 'https://substackcdn.com/image/fetch/$s_!B6IM!,f_auto,q_auto:good,fl_progressive:steep/https%3A%2F%2Fsubstack-post-media.s3.amazonaws.com%2Fpublic%2Fimages%2F1dd3e91e-e82c-44eb-9881-f71a2ae2ef89_2048x1236.jpeg', // Placeholder image
    substackUrl: 'https://hannliew.substack.com/p/saint-andrews-got-talent', // Replace with your actual post URL
  },
];

const BlogCarousel = () => {
  return (
    <section className="py-12 bg-base-100">
            <header className="bg-base-100">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <h1 className="text-3xl font-serif tracking-tight text-gray-900">Scholastic Development</h1>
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

export default BlogCarousel;